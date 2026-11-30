package area.poc;

import area.poc.workflow.NodeResult;
import area.poc.workflow.OrderWorkflow;
import area.poc.workflow.WorkflowFailedException;
import area.poc.workflow.WorkflowResult;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class OrderController {

    private static final Logger LOG = LoggerFactory.getLogger(OrderController.class);

    private final OrderWorkflow workflow;
    private final OrderRequestValidator validator;
    /** Reads floating point numbers as BigDecimal: 10.123 stays exact, 1e30 does not overflow. */
    private final ObjectMapper reader;

    public OrderController(OrderWorkflow workflow, OrderRequestValidator validator, ObjectMapper mapper) {
        this.workflow = workflow;
        this.validator = validator;
        this.reader = mapper.copy()
                .enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
                .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }

    @GetMapping("/up")
    public Map<String, String> up() {
        return Map.of("status", "ok");
    }

    @PostMapping("/api/poc/orders")
    public ResponseEntity<Map<String, Object>> store(HttpServletRequest request) throws IOException {
        JsonNode body;
        try {
            body = reader.readTree(request.getInputStream());
        } catch (JsonProcessingException e) {
            return json(HttpStatus.BAD_REQUEST, Map.of("message", "Malformed JSON body."));
        }
        if (body == null || body.isMissingNode()) {
            return json(HttpStatus.BAD_REQUEST, Map.of("message", "Malformed JSON body."));
        }

        OrderRequestValidator.Result checked = validator.validate(body);
        if (!checked.errors().isEmpty()) {
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message", "The given data was invalid.");
            response.put("errors", checked.errors());
            return json(HttpStatus.UNPROCESSABLE_ENTITY, response);
        }

        try {
            WorkflowResult result = workflow.run(checked.trigger());
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("run_id", result.runId());
            response.put("status", result.status());
            response.put("nodes", nodes(result.nodes()));
            return json(HttpStatus.CREATED, response);
        } catch (WorkflowFailedException e) {
            // The cause goes to the logs only.
            LOG.error("Workflow run {} failed at node {}", e.runId(), e.failedNode(), e.getCause());
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message", "Workflow execution failed.");
            response.put("run_id", e.runId());
            response.put("failed_node", e.failedNode());
            response.put("nodes", nodes(e.nodes()));
            return json(HttpStatus.INTERNAL_SERVER_ERROR, response);
        }
    }

    private static List<Map<String, String>> nodes(List<NodeResult> nodes) {
        return nodes.stream().map(n -> Map.of("id", n.id(), "status", n.status())).toList();
    }

    private static ResponseEntity<Map<String, Object>> json(HttpStatus status, Map<String, ?> body) {
        @SuppressWarnings("unchecked")
        Map<String, Object> typed = (Map<String, Object>) body;
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(typed);
    }
}
