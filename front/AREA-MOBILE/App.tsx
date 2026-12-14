import { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";

import { LoginScreen } from "./src/screens/LoginScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { WorkflowDetailScreen } from "./src/screens/WorkflowDetailScreen";
import { WorkflowListScreen } from "./src/screens/WorkflowListScreen";
import type { Workflow } from "./src/types";
import type { Language } from "./src/i18n";
import { storage } from "./src/storage";
import { api } from "./src/api";
import { colors } from "./src/theme";
import { DEFAULT_SERVER_URL } from "./src/config";

type Screen = "workflows" | "detail" | "settings";
type AuthScreen = "login" | "register";

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authScreen, setAuthScreen] = useState<AuthScreen>("login");
  const [language, setLanguage] = useState<Language>("fr");
  const serverUrl = DEFAULT_SERVER_URL;
  const [screen, setScreen] = useState<Screen>("workflows");
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(
    null,
  );
  const [workflows, setWorkflows] = useState<Workflow[]>([]);

  useEffect(() => {
    storage.getSession().then((session) => {
      if (session) setAuthenticated(true);
    });
    storage.getLanguage().then((value) => {
      if (value === "fr" || value === "en") setLanguage(value);
    });
  }, []);

  if (!authenticated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        {authScreen === "login" && (
          <LoginScreen
            language={language}
            onLogin={async (email, password) => {
              const result = await api.login(serverUrl, email, password);
              await storage.setAuth(email, result.token);
              setAuthenticated(true);
            }}
            onRegister={() => setAuthScreen("register")}
            onLanguageChange={() => {
              const next = language === "fr" ? "en" : "fr";
              setLanguage(next);
              storage.setLanguage(next);
            }}
          />
        )}
        {authScreen === "register" && (
          <RegisterScreen
            language={language}
            onBack={() => setAuthScreen("login")}
            onRegistered={async (email, password) => {
              await api.register(serverUrl, email, password);
              setAuthScreen("login");
            }}
          />
        )}
      </SafeAreaView>
    );
  }

  const updateWorkflow = (workflow: Workflow) => {
    setWorkflows((current) =>
      current.map((item) => (item.id === workflow.id ? workflow : item)),
    );
    setSelectedWorkflow(workflow);
  };

  const openWorkflow = (workflow: Workflow) => {
    setSelectedWorkflow(workflow);
    setScreen("detail");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        {screen === "workflows" && (
          <WorkflowListScreen
            workflows={workflows}
            onOpenWorkflow={openWorkflow}
            onToggleWorkflow={(workflow, enabled) =>
              updateWorkflow({ ...workflow, enabled })
            }
            onOpenSettings={() => setScreen("settings")}
          />
        )}
        {screen === "detail" && selectedWorkflow && (
          <WorkflowDetailScreen
            workflow={selectedWorkflow}
            onBack={() => setScreen("workflows")}
            onWorkflowChange={updateWorkflow}
          />
        )}
        {screen === "settings" && (
          <SettingsScreen
            language={language}
            onLanguageChange={(next) => {
              setLanguage(next);
              storage.setLanguage(next);
            }}
            onBack={() => setScreen("workflows")}
            onLogout={() => {
              storage.clearSession();
              setAuthenticated(false);
              setAuthScreen("login");
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.midnight },
  content: { flex: 1 },
});
