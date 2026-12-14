import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { Language } from "../i18n";
import { t } from "../i18n";
import { colors } from "../theme";

type Props = {
  language: Language;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: () => void;
  onLanguageChange: () => void;
};

export function LoginScreen({
  language,
  onLogin,
  onRegister,
  onLanguageChange,
}: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password.trim()) {
      setError(t(language, "required"));
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onLogin(email.trim(), password);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t(language, "invalidCredentials"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={onLanguageChange} style={styles.language}>
        <Text style={styles.languageText}>
          {language === "fr" ? "EN" : "FR"}
        </Text>
      </Pressable>
      <Text style={styles.brand}>AREA</Text>
      <Text style={styles.title}>{t(language, "loginTitle")}</Text>
      <Text style={styles.subtitle}>{t(language, "loginSubtitle")}</Text>
      <Text style={styles.label}>{t(language, "email")}</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="toi@example.com"
        style={styles.input}
      />
      <Text style={styles.label}>{t(language, "password")}</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="••••••••"
        style={styles.input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable disabled={busy} onPress={submit} style={styles.button}>
        <Text style={styles.buttonText}>
          {busy ? "…" : t(language, "login")}
        </Text>
      </Pressable>
      <Pressable onPress={onRegister} style={styles.linkButton}>
        <Text style={styles.link}>{t(language, "register")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  language: {
    alignSelf: "flex-end",
    padding: 8,
    position: "absolute",
    right: 18,
    top: 18,
  },
  languageText: { color: colors.yellow, fontWeight: "800" },
  brand: {
    alignSelf: "center",
    color: colors.yellow,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 4,
    marginTop: 12,
  },
  title: {
    color: colors.white,
    fontSize: 30,
    fontWeight: "800",
    marginTop: 40,
  },
  subtitle: {
    color: colors.lilac,
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 28,
    marginTop: 8,
  },
  label: {
    color: colors.lilac,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    backgroundColor: colors.lilac,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    padding: 14,
  },
  error: { color: colors.danger, marginTop: 10 },
  button: {
    alignItems: "center",
    backgroundColor: colors.yellow,
    borderRadius: 8,
    marginTop: 22,
    padding: 15,
  },
  buttonText: { color: colors.midnight, fontSize: 16, fontWeight: "800" },
  secondaryButton: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 10,
    padding: 14,
  },
  secondaryText: { color: colors.lilac, fontWeight: "600" },
  linkButton: { alignItems: "center", padding: 14 },
  link: { color: colors.yellow, fontWeight: "700" },
});
