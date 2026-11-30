package area.poc.workflow;

import java.util.List;

/** A node crashed. The cause is for the logs, never for the client. */
public class WorkflowFailedException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final String runId;
    private final String failedNode;
    private final transient List<NodeResult> nodes;

    public WorkflowFailedException(String runId, String failedNode, List<NodeResult> nodes, Throwable cause) {
        super("Workflow execution failed.", cause);
        this.runId = runId;
        this.failedNode = failedNode;
        this.nodes = List.copyOf(nodes);
    }

    public String runId() {
        return runId;
    }

    public String failedNode() {
        return failedNode;
    }

    public List<NodeResult> nodes() {
        return nodes;
    }
}
