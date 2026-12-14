import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useState } from "react";
import type { Workflow } from "../types";
import { colors } from "../theme";

type Props = {
  workflow: Workflow;
  onBack: () => void;
  onToggleWorkflow: (workflow: Workflow, enabled: boolean) => Promise<void>;
};

export function WorkflowDetailScreen({
  workflow,
  onBack,
  onToggleWorkflow,
}: Props) {
  const [toggleError, setToggleError] = useState<string | null>(null);

  const handleToggle = async (enabled: boolean) => {
    setToggleError(null);
    try {
      await onToggleWorkflow(workflow, enabled);
    } catch (error) {
      setToggleError(
        error instanceof Error
          ? error.message
          : "Impossible de modifier ce workflow.",
      );
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={onBack}>
        <Text style={styles.back}>‹ Retour</Text>
      </Pressable>
      <Text style={styles.title}>{workflow.name}</Text>
      <Text style={styles.service}>{workflow.service}</Text>
      <View style={styles.statusCard}>
        <View>
          <Text style={styles.statusLabel}>Statut du workflow</Text>
          <Text style={styles.status}>
            {workflow.enabled ? "Actif" : "Désactivé"}
          </Text>
        </View>
        <Switch
          value={workflow.enabled}
          onValueChange={(enabled) => void handleToggle(enabled)}
        />
      </View>
      {toggleError ? <Text style={styles.error}>{toggleError}</Text> : null}
      <Text style={styles.description}>{workflow.description}</Text>
      <Text style={styles.sectionTitle}>Historique des exécutions</Text>
      {workflow.executions.length === 0 ? (
        <Text style={styles.empty}>Aucune exécution pour le moment.</Text>
      ) : (
        workflow.executions.map((execution) => (
          <View key={execution.id} style={styles.execution}>
            <View
              style={[
                styles.dot,
                execution.status === "success"
                  ? styles.success
                  : execution.status === "failed"
                    ? styles.failed
                    : styles.running,
              ]}
            />
            <View style={styles.executionContent}>
              <Text style={styles.executionStatus}>
                {execution.status === "success"
                  ? "Réussie"
                  : execution.status === "failed"
                    ? "Échouée"
                    : "En cours"}
              </Text>
              <Text style={styles.executionSummary}>{execution.summary}</Text>
              <Text style={styles.date}>{execution.date}</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, padding: 24 },
  back: {
    color: colors.yellow,
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  title: { color: colors.white, fontSize: 30, fontWeight: "800" },
  service: { color: colors.lilac, fontSize: 15 },
  statusCard: {
    alignItems: "center",
    backgroundColor: colors.lilac,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 18,
    marginTop: 10,
  },
  statusLabel: { color: colors.muted, fontSize: 13 },
  status: { color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 5 },
  description: { color: colors.lilac, fontSize: 15, lineHeight: 22 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  sectionTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 18,
  },
  empty: { color: colors.lilac, paddingVertical: 18 },
  execution: {
    alignItems: "flex-start",
    backgroundColor: colors.lilac,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    padding: 15,
  },
  dot: { borderRadius: 5, height: 10, marginTop: 5, width: 10 },
  success: { backgroundColor: colors.success },
  failed: { backgroundColor: colors.danger },
  running: { backgroundColor: colors.yellow },
  executionContent: { marginLeft: 12 },
  executionStatus: { color: colors.text, fontSize: 15, fontWeight: "700" },
  executionSummary: { color: colors.text, fontSize: 14, marginTop: 3 },
  date: { color: colors.muted, fontSize: 12, marginTop: 5 },
});
