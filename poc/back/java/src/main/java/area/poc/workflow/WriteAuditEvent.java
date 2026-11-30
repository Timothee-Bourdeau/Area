package area.poc.workflow;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Reaction: writes one audit row. */
@Component
public class WriteAuditEvent implements Reaction {

    private static final String SQL =
            "INSERT INTO audit_events (run_id, order_id, event, amount, payload) VALUES (?, ?, ?, ?, ?)";

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public WriteAuditEvent(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @Override
    public Map<String, Object> handle(RunContext context) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("currency", context.get("trigger.currency"));
        payload.put("customer", context.get("trigger.customer"));
        BigDecimal amount = (BigDecimal) context.get("trigger.amount");
        try {
            jdbc.update(SQL,
                    context.runId(),
                    context.get("trigger.order_id"),
                    "order.received",
                    amount.doubleValue(),
                    mapper.writeValueAsString(payload));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot encode the audit payload.", e);
        }
        Long id = jdbc.queryForObject("SELECT last_insert_rowid()", Long.class);
        return Map.of("audit_event_id", id == null ? 0L : id);
    }
}
