package area.poc;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * Real HTTP against a real server on a random port. Each Spring context gets its own SQLite
 * file, emptied before every test.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "logging.level.root=WARN")
abstract class HttpTestBase {

    protected static final ObjectMapper JSON = new ObjectMapper();
    // HTTP/1.1 only: no h2c upgrade, so the body is sent exactly as the test builds it.
    private static final HttpClient CLIENT = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    @LocalServerPort
    private int port;

    @Autowired
    protected JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("poc.db-path", () -> {
            try {
                return Files.createTempDirectory("poc-test").resolve("poc.sqlite").toString();
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        });
    }

    @BeforeEach
    void emptyTables() {
        jdbc.update("DELETE FROM audit_events");
    }

    /** Result of a request: status and parsed JSON body. */
    protected record Reply(int status, String raw, JsonNode json) {
    }

    protected Reply get(String path) throws Exception {
        return send(HttpRequest.newBuilder(uri(path)).GET().build());
    }

    /** POST with a Content-Length header (the client computes it from the string). */
    protected Reply post(String json) throws Exception {
        return send(request().POST(BodyPublishers.ofString(json, StandardCharsets.UTF_8)).build());
    }

    /** POST without Content-Length: the client uses chunked transfer encoding. */
    protected Reply postChunked(String json) throws Exception {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        return send(request().POST(BodyPublishers.ofInputStream(() -> new ByteArrayInputStream(bytes))).build());
    }

    protected static String order(String amount) {
        return "{\"order_id\":\"ORD-1\",\"amount\":" + amount + "}";
    }

    protected static String orderWith(String extraFields) {
        return "{\"order_id\":\"ORD-1\",\"amount\":50," + extraFields + "}";
    }

    protected int count(String table) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Integer.class);
        return n == null ? 0 : n;
    }

    private HttpRequest.Builder request() {
        return HttpRequest.newBuilder(uri("/api/poc/orders"))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json");
    }

    private URI uri(String path) {
        return URI.create("http://127.0.0.1:" + port + path);
    }

    private Reply send(HttpRequest request) throws Exception {
        HttpResponse<String> response = CLIENT.send(request, BodyHandlers.ofString());
        String raw = response.body();
        JsonNode json = raw.isEmpty() ? null : JSON.readTree(raw);
        return new Reply(response.statusCode(), raw, json);
    }

}
