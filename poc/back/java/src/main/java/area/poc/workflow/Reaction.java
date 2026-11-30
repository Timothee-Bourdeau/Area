package area.poc.workflow;

import java.util.Map;

public interface Reaction {

    /** Runs the reaction and returns the values it publishes to later nodes. */
    Map<String, Object> handle(RunContext context);
}
