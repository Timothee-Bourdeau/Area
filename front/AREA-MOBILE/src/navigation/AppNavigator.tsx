import { useState } from "react";
import { View } from "react-native";
import { SettingsScreen } from "../screens/SettingsScreen";
import { WorkflowDetailScreen } from "../screens/WorkflowDetailScreen";
import { WorkflowListScreen } from "../screens/WorkflowListScreen";
import { useWorkflows } from "../hooks/useWorkflows";
import type { Language } from "../i18n";
import type { Workflow } from "../types";

type Props = {
  language: Language;
  serverUrl: string;
  onLanguageChange: (language: Language) => void;
  onLogout: () => void;
  onSessionExpired: () => void;
};

export function AppNavigator({
  language,
  serverUrl,
  onLanguageChange,
  onLogout,
  onSessionExpired,
}: Props) {
  const [screen, setScreen] = useState<"workflows" | "detail" | "settings">(
    "workflows",
  );
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(
    null,
  );
  const { workflows, loading, error, toggleWorkflow } = useWorkflows({
    serverUrl,
    onSessionExpired,
  });

  const openWorkflow = (workflow: Workflow) => {
    setSelectedWorkflow(workflow);
    setScreen("detail");
  };

  const toggleSelectedWorkflow = async (
    workflow: Workflow,
    enabled: boolean,
  ) => {
    const updatedWorkflow = await toggleWorkflow(workflow, enabled);
    setSelectedWorkflow(updatedWorkflow);
  };

  return (
    <View style={{ flex: 1 }}>
      {screen === "workflows" && (
        <WorkflowListScreen
          workflows={workflows}
          loading={loading}
          error={error}
          onOpenWorkflow={openWorkflow}
          onToggleWorkflow={async (workflow, enabled) => {
            await toggleWorkflow(workflow, enabled);
          }}
          onOpenSettings={() => setScreen("settings")}
        />
      )}
      {screen === "detail" && selectedWorkflow && (
        <WorkflowDetailScreen
          workflow={selectedWorkflow}
          onBack={() => setScreen("workflows")}
          onToggleWorkflow={toggleSelectedWorkflow}
        />
      )}
      {screen === "settings" && (
        <SettingsScreen
          language={language}
          onLanguageChange={onLanguageChange}
          onBack={() => setScreen("workflows")}
          onLogout={onLogout}
        />
      )}
    </View>
  );
}
