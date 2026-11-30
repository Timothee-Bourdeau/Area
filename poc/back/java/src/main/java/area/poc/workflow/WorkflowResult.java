package area.poc.workflow;

import java.util.List;

public record WorkflowResult(String runId, String status, List<NodeResult> nodes) {
}
