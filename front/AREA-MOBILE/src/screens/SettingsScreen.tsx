import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Language } from "../i18n";
import { t } from "../i18n";
import { colors } from "../theme";

type Props = {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onBack: () => void;
  onLogout: () => void;
};

export function SettingsScreen({
  language,
  onLanguageChange,
  onBack,
  onLogout,
}: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack}>
        <Text style={styles.back}>‹ {t(language, "back")}</Text>
      </Pressable>
      <Text style={styles.title}>{t(language, "settings")}</Text>
      <Text style={styles.languageLabel}>{t(language, "language")}</Text>
      <View style={styles.languageRow}>
        <Pressable
          onPress={() => onLanguageChange("fr")}
          style={[styles.languageButton, language === "fr" && styles.selected]}
        >
          <Text
            style={[
              styles.languageText,
              language === "fr" && styles.selectedText,
            ]}
          >
            Français
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onLanguageChange("en")}
          style={[styles.languageButton, language === "en" && styles.selected]}
        >
          <Text
            style={[
              styles.languageText,
              language === "en" && styles.selectedText,
            ]}
          >
            English
          </Text>
        </Pressable>
      </View>
      <Pressable onPress={onLogout} style={styles.logout}>
        <Text style={styles.logoutText}>{t(language, "logout")}</Text>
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
    marginBottom: 24,
  },
  title: {
    color: colors.white,
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 28,
  },
  languageLabel: {
    color: colors.lilac,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 28,
  },
  languageRow: { gap: 10, marginTop: 10 },
  languageButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 10,
    width: "100%",
  },
  languageText: { color: colors.lilac, fontWeight: "700", textAlign: "center" },
  selected: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  selectedText: { color: colors.midnight },
  logout: {
    alignItems: "center",
    borderColor: colors.danger,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 36,
    padding: 14,
    width: "100%",
  },
  logoutText: { color: colors.danger, fontWeight: "700" },
});
