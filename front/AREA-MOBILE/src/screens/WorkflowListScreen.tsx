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
  workflows: Workflow[];
  loading: boolean;
  error: string;
  onOpenWorkflow: (workflow: Workflow) => void;
  onToggleWorkflow: (workflow: Workflow, enabled: boolean) => Promise<void>;
  onOpenSettings: () => void;
};

export function WorkflowListScreen({
  workflows,
  loading,
  error,
  onOpenWorkflow,
  onToggleWorkflow,
  onOpenSettings,
}: Props) {
  const [toggleError, setToggleError] = useState("");

  async function handleToggle(workflow: Workflow, enabled: boolean) {
    setToggleError("");
    try {
      await onToggleWorkflow(workflow, enabled);
    } catch (reason) {
      setToggleError(
        reason instanceof Error
          ? reason.message
          : "Impossible de modifier l’AREA.",
      );
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>AREA MOBILE</Text>
          <Text style={styles.title}>Mes workflows</Text>
        </View>
        <Pressable
          onPress={onOpenSettings}
          accessibilityLabel="Ouvrir les paramètres"
          style={styles.settingsButton}
        >
          <View style={styles.settingsIcon}>
            <View style={styles.settingsCore} />
          </View>
        </Pressable>
      </View>
      <Text style={styles.subtitle}>
        Active, désactive et consulte tes automatisations.
      </Text>
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Workflows actifs</Text>
        <Text style={styles.summaryValue}>
          {workflows.filter((workflow) => workflow.enabled).length}
        </Text>
      </View>
      {error || toggleError ? (
        <Text style={styles.error}>{error || toggleError}</Text>
      ) : loading ? (
        <Text style={styles.empty}>Chargement des AREA…</Text>
      ) : workflows.length === 0 ? (
        <Text style={styles.empty}>Aucun workflow pour le moment.</Text>
      ) : (
        workflows.map((workflow) => (
          <Pressable
            key={workflow.id}
            onPress={() => onOpenWorkflow(workflow)}
            style={styles.card}
          >
            <View style={styles.cardHeader}>
              <View style={styles.icon}>
                <Text style={styles.iconText}>
                  {workflow.service.charAt(0)}
                </Text>
              </View>
              <View style={styles.cardTitle}>
                <Text style={styles.name}>{workflow.name}</Text>
                <Text style={styles.service}>{workflow.service}</Text>
              </View>
              <Switch
                value={workflow.enabled}
                onValueChange={(enabled) =>
                  void handleToggle(workflow, enabled)
                }
              />
            </View>
            <Text style={styles.description}>{workflow.description}</Text>
            <Text style={styles.lastRun}>
              Dernière exécution · {workflow.lastRun}
            </Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, padding: 24 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: colors.yellow,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  title: { color: colors.white, fontSize: 30, fontWeight: "800", marginTop: 4 },
  settingsButton: {
    alignItems: "center",
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  settingsIcon: {
    alignItems: "center",
    borderColor: colors.yellow,
    borderRadius: 10,
    borderWidth: 3,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  settingsCore: {
    backgroundColor: colors.yellow,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  subtitle: {
    color: colors.lilac,
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 4,
  },
  summary: { backgroundColor: colors.lilac, borderRadius: 10, padding: 18 },
  summaryLabel: { color: colors.text, fontSize: 14, fontWeight: "600" },
  summaryValue: {
    color: colors.midnight,
    fontSize: 30,
    fontWeight: "800",
    marginTop: 4,
  },
  error: {
    color: colors.danger,
    paddingVertical: 28,
    textAlign: "center",
  },
  empty: { color: colors.lilac, paddingVertical: 28, textAlign: "center" },
  card: {
    backgroundColor: colors.lilac,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    padding: 16,
  },
  cardHeader: { alignItems: "center", flexDirection: "row" },
  icon: {
    alignItems: "center",
    backgroundColor: colors.lilacDeep,
    borderRadius: 10,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  iconText: { color: colors.text, fontSize: 18, fontWeight: "800" },
  cardTitle: { flex: 1, marginLeft: 12 },
  name: { color: colors.text, fontSize: 16, fontWeight: "700" },
  service: { color: colors.muted, fontSize: 13, marginTop: 3 },
  description: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  lastRun: { color: colors.muted, fontSize: 12, marginTop: 12 },
});
