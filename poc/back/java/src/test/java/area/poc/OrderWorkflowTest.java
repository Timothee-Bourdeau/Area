package area.poc;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;


class OrderWorkflowTest extends HttpTestBase {

    @Test
    void upAnswers200() throws Exception {
        assertThat(get("/up").status()).isEqualTo(200);
    }

    @Test
    void runsTheWorkflowAndWritesOneAuditRow() throws Exception {
        Reply reply = post(order("50"));
        assertThat(reply.status()).isEqualTo(201);
        assertThat(reply.json().path("status").asText()).isEqualTo("completed");
        assertThat(reply.json().has("branch")).isFalse();
        assertThat(reply.json().path("nodes").findValuesAsText("id")).containsExactly("trigger", "audit");
        assertThat(reply.json().path("nodes").findValuesAsText("status")).containsExactly("ok", "ok");
        assertThat(count("audit_events")).isEqualTo(1);
        Map<String, Object> audit = jdbc.queryForMap("SELECT * FROM audit_events");
        assertThat(audit).containsEntry("order_id", "ORD-1").containsEntry("event", "order.received")
                .containsEntry("run_id", reply.json().path("run_id").asText());
        assertThat(jdbc.queryForObject("SELECT amount FROM audit_events", Double.class)).isEqualTo(50.0);
    }

    @Test
    void defaultsTheCurrencyToEur() throws Exception {
        assertThat(post(order("50")).status()).isEqualTo(201);
        String payload = jdbc.queryForObject("SELECT payload FROM audit_events", String.class);
        assertThat(JSON.readTree(payload).path("currency").asText()).isEqualTo("EUR");
    }

    @Nested
    class AmountValidation {
        @ParameterizedTest(name = "amount {0}")
        @ValueSource(strings = {"0", "-10", "-0.01", "\"abc\"", "\"12\"", "\"1e3\"", "null", "true", "[100]",
            "1000000.01", "10.123", "1e30", "{}", "1e999999999", "0.001"})
        void rejectsInvalidAmounts(String amount) throws Exception {
            Reply reply = post(order(amount));

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("amount")).isTrue();
            assertThat(count("audit_events")).isZero();
        }

        @Test
        void rejectsAMissingAmount() throws Exception {
            Reply reply = post("{\"order_id\":\"ORD-1\"}");

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("amount")).isTrue();
        }

        @ParameterizedTest(name = "amount {0}")
        @ValueSource(strings = {"0.01", "49.99", "1000000", "1E+3"})
        void acceptsValidAmounts(String amount) throws Exception {
            assertThat(post(order(amount)).status()).isEqualTo(201);
        }
    }

    @Nested
    class InputValidation {
        static Stream<Arguments> badOrderIds() {
            return Stream.of(
                    Arguments.of("{\"amount\":50}"),
                    Arguments.of("{\"order_id\":\"\",\"amount\":50}"),
                    Arguments.of("{\"order_id\":\"" + "a".repeat(65) + "\",\"amount\":50}"),
                    Arguments.of("{\"order_id\":\"ORD 1\",\"amount\":50}"),
                    Arguments.of("{\"order_id\":\"1'; DROP TABLE audit_events;--\",\"amount\":50}"),
                    Arguments.of("{\"order_id\":\"<script>alert(1)</script>\",\"amount\":50}"),
                    Arguments.of("{\"order_id\":[\"x\"],\"amount\":50}"));
        }

        @ParameterizedTest
        @MethodSource("badOrderIds")
        void rejectsBadOrderIds(String body) throws Exception {
            Reply reply = post(body);

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("order_id")).isTrue();
            assertThat(count("audit_events")).isZero();
        }

        @Test
        void rejectsAnUnknownCurrency() throws Exception {
            Reply reply = post(orderWith("\"currency\":\"XXX\""));

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("currency")).isTrue();
        }

        @Test
        void rejectsANullCurrency() throws Exception {
            Reply reply = post(orderWith("\"currency\":null"));

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("currency")).isTrue();
        }

        @Test
        void rejectsAMalformedJsonBody() throws Exception {
            Reply reply = post("{\"order_id\": \"ORD-1\", \"amount\": ");

            assertThat(reply.status()).isIn(400, 422);
            assertThat(reply.json().has("message")).isTrue();
            assertThat(count("audit_events")).isZero();
        }

        @Test
        void storesHostileTextAsPlainDataAndNeverExecutesIt() throws Exception {
            String hostile = "<script>alert(1)</script>'; DROP TABLE audit_events;-- {{ trigger.amount }}";
            Reply reply = post(orderWith("\"customer\":" + JSON.writeValueAsString(hostile)));

            assertThat(reply.status()).isEqualTo(201);
            String payload = jdbc.queryForObject("SELECT payload FROM audit_events", String.class);
            assertThat(JSON.readTree(payload).path("customer").asText()).isEqualTo(hostile);
            assertThat(count("audit_events")).isEqualTo(1);
        }

        @Test
        void ignoresFieldsItDoesNotKnow() throws Exception {
            Reply reply = post(orderWith("\"id\":99,\"is_admin\":true"));

            assertThat(reply.status()).isEqualTo(201);
            assertThat(jdbc.queryForObject("SELECT id FROM audit_events", Long.class)).isNotEqualTo(99L);
            assertThat(jdbc.queryForObject("SELECT payload FROM audit_events", String.class))
                    .doesNotContain("is_admin");
        }

    }

    @Nested
    class BodySizeLimit {
        private static final String BIG = "{\"order_id\":\"ORD-1\",\"amount\":50,\"customer\":\"%s\"}";

        @Test
        void rejectsABodyLargerThan1MiBWith413() throws Exception {
            Reply reply = post(BIG.formatted("a".repeat(1_048_577)));

            assertThat(reply.status()).isEqualTo(413);
            assertThat(reply.json().path("message").asText()).isEqualTo("Request body too large.");
            assertThat(count("audit_events")).isZero();
        }

        @Test
        void rejectsAnOversizedBodyEvenWhenContentLengthIsMissing() throws Exception {
            Reply reply = postChunked(BIG.formatted("a".repeat(1_048_577)));

            assertThat(reply.status()).isEqualTo(413);
            assertThat(reply.json().path("message").asText()).isEqualTo("Request body too large.");
            assertThat(count("audit_events")).isZero();
        }

        @Test
        void acceptsAChunkedBodyUnderTheLimit() throws Exception {
            assertThat(postChunked(order("50")).status()).isEqualTo(201);
        }

        @Test
        void letsABodyJustUnderTheLimitReachValidation() throws Exception {
            // 422 (customer too long) proves the body went past the size check.
            Reply reply = post(BIG.formatted("a".repeat(1_000_000)));

            assertThat(reply.status()).isEqualTo(422);
            assertThat(reply.json().path("errors").has("customer")).isTrue();
        }

        @Test
        void answers413BeforeValidationEvenForAnInvalidBody() throws Exception {
            Reply reply = post("{\"amount\":\"abc\",\"x\":\"" + "a".repeat(1_048_577) + "\"}");

            assertThat(reply.status()).isEqualTo(413);
        }
    }
}
