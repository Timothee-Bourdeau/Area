package area.poc.workflow;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Fixed workflow of the PoC: trigger -> audit.
 *
 * Failure semantics: the first node that throws stops the run.
 */
@Component
public class OrderWorkflow {

    private final Reaction audit;

    public OrderWorkflow(WriteAuditEvent audit) {
        this.audit = audit;
    }

    /** @throws WorkflowFailedException when a node crashes */
    public WorkflowResult run(Map<String, Object> trigger) {
        RunContext context = new RunContext(UUID.randomUUID().toString(), trigger);
        List<NodeResult> nodes = new ArrayList<>();
        nodes.add(new NodeResult("trigger", "ok"));
        try {
            context.publish("audit", audit.handle(context));
            nodes.add(new NodeResult("audit", "ok"));
        } catch (RuntimeException e) {
            nodes.add(new NodeResult("audit", "failed"));
            throw new WorkflowFailedException(context.runId(), "audit", nodes, e);
        }
        return new WorkflowResult(context.runId(), "completed", List.copyOf(nodes));
    }
}
