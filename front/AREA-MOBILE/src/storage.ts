import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_KEY = 'area.mobile.session';
const SERVER_KEY = 'area.mobile.server';
const LANGUAGE_KEY = 'area.mobile.language';
const TOKEN_KEY = 'area.mobile.token';

export const storage = {
  async getSession() { return AsyncStorage.getItem(SESSION_KEY); },
  async setSession(email: string) { return AsyncStorage.setItem(SESSION_KEY, email); },
  async getToken() { return AsyncStorage.getItem(TOKEN_KEY); },
  async setAuth(email: string, token: string) { await AsyncStorage.setItem(SESSION_KEY, email); return AsyncStorage.setItem(TOKEN_KEY, token); },
  async clearSession() { await AsyncStorage.removeItem(SESSION_KEY); return AsyncStorage.removeItem(TOKEN_KEY); },
  async getServer() { return AsyncStorage.getItem(SERVER_KEY); },
  async setServer(value: string) { return AsyncStorage.setItem(SERVER_KEY, value); },
  async getLanguage() { return AsyncStorage.getItem(LANGUAGE_KEY); },
  async setLanguage(value: string) { return AsyncStorage.setItem(LANGUAGE_KEY, value); },
};
