package area.poc.workflow;

import java.util.HashMap;
import java.util.Map;

/**
 * Data shared between the nodes of one workflow run.
 *
 * Each node publishes a set of values under its own id. Later nodes read them with a key path
 * such as "trigger.amount". A missing key is an error: the lookup never falls back to a default.
 */
public final class RunContext {

    private final String runId;
    private final Map<String, Map<String, Object>> outputs = new HashMap<>();

    public RunContext(String runId, Map<String, Object> trigger) {
        this.runId = runId;
        this.outputs.put("trigger", trigger);
    }

    public String runId() {
        return runId;
    }

    public void publish(String nodeId, Map<String, Object> values) {
        outputs.put(nodeId, values);
    }

    public Object get(String path) {
        String[] parts = path.split("\\.", 2);
        if (parts.length != 2) {
            throw unknown(path);
        }
        Map<String, Object> node = outputs.get(parts[0]);
        if (node == null || !node.containsKey(parts[1])) {
            throw unknown(path);
        }
        return node.get(parts[1]);
    }

    private static IllegalArgumentException unknown(String path) {
        return new IllegalArgumentException("Unknown key path [" + path + "].");
    }
}
