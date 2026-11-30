package area.poc.workflow;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Engine tests, without Spring. */
class RunContextTest {

    @Test
    void readsPublishedValuesByKeyPath() {
        RunContext context = new RunContext("run-1", Map.of("amount", 10));
        context.publish("audit", Map.of("audit_event_id", 7L));
        assertThat(context.get("trigger.amount")).isEqualTo(10);
        assertThat(context.get("audit.audit_event_id")).isEqualTo(7L);
    }

    @ParameterizedTest
    @ValueSource(strings = {"trigger.nope", "audit.id", "trigger", ""})
    void failsOnAnUnknownKeyNodeOrPathWithoutDot(String path) {
        RunContext context = new RunContext("run-1", Map.of("amount", 10));
        assertThatThrownBy(() -> context.get(path))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unknown key path");
    }
}
