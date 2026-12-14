import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { Language } from "../i18n";
import { t } from "../i18n";
import { colors } from "../theme";

type Props = {
  language: Language;
  onBack: () => void;
  onRegistered: (email: string, password: string) => Promise<void>;
};

export function RegisterScreen({ language, onBack, onRegistered }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!email.trim() || !password || !confirmation)
      return setError(t(language, "required"));
    if (!email.includes("@")) return setError(t(language, "invalidEmail"));
    if (password !== confirmation)
      return setError(
        language === "fr"
          ? "Les mots de passe ne correspondent pas."
          : "Passwords do not match.",
      );
    setBusy(true);
    try {
      await onRegistered(email.trim(), password);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Registration failed.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack}>
        <Text style={styles.back}>‹ {t(language, "back")}</Text>
      </Pressable>
      <Text style={styles.title}>{t(language, "registerTitle")}</Text>
      <Text style={styles.subtitle}>{t(language, "registerSubtitle")}</Text>
      <Text style={styles.label}>{t(language, "email")}</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      <Text style={styles.label}>{t(language, "password")}</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />
      <Text style={styles.label}>
        {language === "fr" ? "Confirmer le mot de passe" : "Confirm password"}
      </Text>
      <TextInput
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        style={styles.input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable disabled={busy} onPress={submit} style={styles.button}>
        <Text style={styles.buttonText}>
          {busy ? "…" : t(language, "register")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  back: {
    color: colors.yellow,
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 36,
  },
  title: { color: colors.white, fontSize: 30, fontWeight: "800" },
  subtitle: {
    color: colors.lilac,
    fontSize: 16,
    marginBottom: 24,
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
});
