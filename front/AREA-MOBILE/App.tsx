import { useCallback, useEffect, useState } from "react";
import { SafeAreaView, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AuthFlow } from "./src/components/AuthFlow";
import { AppNavigator } from "./src/navigation/AppNavigator";
import type { Language } from "./src/i18n";
import { api } from "./src/api";
import { colors } from "./src/theme";
import { DEFAULT_SERVER_URL } from "./src/config";
import { storage } from "./src/storage";

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [language, setLanguage] = useState<Language>("fr");
  const serverUrl = DEFAULT_SERVER_URL;

  useEffect(() => {
    void storage.getSession().then((session) => {
      if (session) setAuthenticated(true);
    });
    void storage.getLanguage().then((value) => {
      if (value === "fr" || value === "en") setLanguage(value);
    });
  }, []);

  const handleLogin = async (email: string, password: string) => {
    const result = await api.login(serverUrl, email, password);
    await storage.setAuth(email, result.token);
    setAuthenticated(true);
  };

  const handleRegister = (email: string, password: string) =>
    api.register(serverUrl, email, password).then(() => undefined);

  const handleLanguageChange = (next: Language) => {
    setLanguage(next);
    void storage.setLanguage(next);
  };

  const handleLogout = useCallback(() => {
    void storage.clearSession();
    setAuthenticated(false);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {authenticated ? (
        <AppNavigator
          language={language}
          serverUrl={serverUrl}
          onLanguageChange={handleLanguageChange}
          onLogout={handleLogout}
          onSessionExpired={handleLogout}
        />
      ) : (
        <AuthFlow
          language={language}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLanguageChange={handleLanguageChange}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.midnight },
});
