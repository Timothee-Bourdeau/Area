import { useEffect, useState } from "react";
import { api } from "../api";
import { areaToWorkflow } from "../areaMapper";
import { storage } from "../storage";
import type { Workflow } from "../types";

type UseWorkflowsOptions = {
  serverUrl: string;
  onSessionExpired: () => void;
};

export function useWorkflows({
  serverUrl,
  onSessionExpired,
}: UseWorkflowsOptions) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadWorkflows() {
      const token = await storage.getToken();
      if (!token) {
        if (active) {
          await storage.clearSession();
          onSessionExpired();
        }
        return;
      }

      setLoading(true);
      setError("");

      try {
        const areas = await api.areas(serverUrl, token);
        if (active) setWorkflows(areas.map(areaToWorkflow));
      } catch (reason) {
        if (!active) return;

        const message = reason instanceof Error ? reason.message : "";
        if (/token/i.test(message)) {
          await storage.clearSession();
          onSessionExpired();
        }
        setError(message || "Impossible de charger les AREA.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadWorkflows();
    return () => {
      active = false;
    };
  }, [onSessionExpired, serverUrl]);

  async function toggleWorkflow(workflow: Workflow, enabled: boolean) {
    const token = await storage.getToken();
    if (!token) throw new Error("Session expirée.");

    const area = await api.updateArea(serverUrl, token, workflow.id, {
      enabled,
    });
    const updatedWorkflow = areaToWorkflow(area);

    setWorkflows((current) =>
      current.map((item) =>
        item.id === updatedWorkflow.id ? updatedWorkflow : item,
      ),
    );

    return updatedWorkflow;
  }

  return { workflows, loading, error, toggleWorkflow };
}
