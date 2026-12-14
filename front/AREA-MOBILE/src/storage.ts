import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "area.mobile.session";
const LANGUAGE_KEY = "area.mobile.language";
const TOKEN_KEY = "area.mobile.token";

function normalizeToken(value: string | null) {
  if (!value) return null;

  const token = value.trim().replace(/^Token\s+/i, "");
  return token && !/\s/.test(token) ? token : null;
}

export const storage = {
  async getSession() {
    return AsyncStorage.getItem(SESSION_KEY);
  },
  async setSession(email: string) {
    return AsyncStorage.setItem(SESSION_KEY, email);
  },
  async getToken() {
    const rawToken = await AsyncStorage.getItem(TOKEN_KEY);
    const token = normalizeToken(rawToken);

    if (rawToken && token && rawToken !== token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } else if (rawToken && !token) {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }

    return token;
  },
  async setAuth(email: string, token: string) {
    const normalizedToken = normalizeToken(token);
    if (!normalizedToken) throw new Error("Token de connexion invalide.");

    await AsyncStorage.setItem(SESSION_KEY, email);
    return AsyncStorage.setItem(TOKEN_KEY, normalizedToken);
  },
  async clearSession() {
    await AsyncStorage.removeItem(SESSION_KEY);
    return AsyncStorage.removeItem(TOKEN_KEY);
  },
  async getLanguage() {
    return AsyncStorage.getItem(LANGUAGE_KEY);
  },
  async setLanguage(value: string) {
    return AsyncStorage.setItem(LANGUAGE_KEY, value);
  },
};
