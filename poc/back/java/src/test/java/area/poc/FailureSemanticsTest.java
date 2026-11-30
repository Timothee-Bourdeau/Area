package area.poc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

import area.poc.workflow.RunContext;
import area.poc.workflow.WriteAuditEvent;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.mockito.Mockito;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

/** Reactions are real beans wrapped in spies: a test makes one of them crash on demand. */
@ExtendWith(OutputCaptureExtension.class)
class FailureSemanticsTest extends HttpTestBase {

    @MockitoSpyBean
    private WriteAuditEvent audit;

    @AfterEach
    void restore() {
        Mockito.reset(audit);
    }

    @Test
    void hidesTheCauseOfAnAuditFailureFromTheClient(CapturedOutput output) throws Exception {
        doThrow(new IllegalStateException("secret database path /var/www/db.sqlite"))
                .when(audit).handle(any(RunContext.class));

        Reply reply = post(order("50"));

        assertThat(reply.status()).isEqualTo(500);
        assertThat(reply.json().path("message").asText()).isEqualTo("Workflow execution failed.");
        assertThat(reply.json().path("failed_node").asText()).isEqualTo("audit");
        assertThat(reply.json().path("run_id").asText()).isNotEmpty();
        assertThat(reply.json().path("nodes").get(1).path("status").asText()).isEqualTo("failed");
        assertThat(reply.json().path("nodes")).hasSize(2);
        assertThat(reply.json().has("exception")).isFalse();
        assertThat(reply.json().has("trace")).isFalse();
        assertThat(reply.raw()).doesNotContain("secret database path").doesNotContain("trace")
                .doesNotContain("exception");
        assertThat(count("audit_events")).isZero();
        // The cause is not lost: it is in the server logs.
        assertThat(output.getAll()).contains("secret database path");
    }
}
