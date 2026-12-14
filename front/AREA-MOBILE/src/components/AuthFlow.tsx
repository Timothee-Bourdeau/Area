import { useState } from "react";
import { LoginScreen } from "../screens/LoginScreen";
import { RegisterScreen } from "../screens/RegisterScreen";
import type { Language } from "../i18n";

type Props = {
  language: Language;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string) => Promise<void>;
  onLanguageChange: (language: Language) => void;
};

export function AuthFlow({
  language,
  onLogin,
  onRegister,
  onLanguageChange,
}: Props) {
  const [screen, setScreen] = useState<"login" | "register">("login");

  return screen === "login" ? (
    <LoginScreen
      language={language}
      onLogin={onLogin}
      onRegister={() => setScreen("register")}
      onLanguageChange={() => onLanguageChange(language === "fr" ? "en" : "fr")}
    />
  ) : (
    <RegisterScreen
      language={language}
      onBack={() => setScreen("login")}
      onRegistered={async (email, password) => {
        await onRegister(email, password);
        setScreen("login");
      }}
    />
  );
}
