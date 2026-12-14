import type { ApiArea } from "./api";
import type { Workflow } from "./types";

export function areaToWorkflow(area: ApiArea): Workflow {
  return {
    id: area.id,
    name: area.name,
    description: area.description,
    service:
      area.nodes
        .map((node) =>
          typeof node.config.key === "string" ? node.config.key : node.type,
        )
        .join(" → ") || "AREA",
    enabled: area.enabled,
    lastRun: "Aucune exécution dans cette session",
    executions: [],
    nodes: area.nodes.map((node) => ({
      id: node.id,
      type: node.type,
      key: typeof node.config.key === "string" ? node.config.key : undefined,
    })),
  };
}
