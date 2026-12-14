import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Language } from '../i18n';
import { t } from '../i18n';
import { storage } from '../storage';

type Props = { language: Language; onLanguageChange: (language: Language) => void; onServerChange: (value: string) => void; onBack: () => void; onLogout: () => void };

export function SettingsScreen({ language, onLanguageChange, onServerChange, onBack, onLogout }: Props) {
  const [serverUrl, setServerUrl] = useState('http://10.0.2.2:8081');
  const [saved, setSaved] = useState(false);
  useEffect(() => { storage.getServer().then((value) => { const next = value === 'http://10.0.2.2:8000' ? 'http://10.0.2.2:8081' : value; if (next) setServerUrl(next); if (value !== next && next) storage.setServer(next); }); }, []);
  return <View style={styles.container}>
    <Pressable onPress={onBack}><Text style={styles.back}>‹ {t(language, 'back')}</Text></Pressable><Text style={styles.title}>{t(language, 'settings')}</Text>
    <Text style={styles.label}>{t(language, 'server')}</Text><TextInput autoCapitalize="none" autoCorrect={false} value={serverUrl} onChangeText={(value) => { setServerUrl(value); setSaved(false); }} style={styles.input} />
    <Text style={styles.help}>{t(language, 'serverHelp')}</Text><Pressable onPress={() => { storage.setServer(serverUrl); onServerChange(serverUrl); setSaved(true); }} style={styles.button}><Text style={styles.buttonText}>{t(language, 'save')}</Text></Pressable>{saved ? <Text style={styles.success}>{t(language, 'saved')}</Text> : null}
    <Text style={styles.languageLabel}>{t(language, 'language')}</Text><View style={styles.languageRow}><Pressable onPress={() => onLanguageChange('fr')} style={[styles.languageButton, language === 'fr' && styles.selected]}><Text>Français</Text></Pressable><Pressable onPress={() => onLanguageChange('en')} style={[styles.languageButton, language === 'en' && styles.selected]}><Text>English</Text></Pressable></View>
    <Pressable onPress={onLogout} style={styles.logout}><Text style={styles.logoutText}>{t(language, 'logout')}</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 24 }, back: { color: '#2563EB', fontSize: 16, fontWeight: '600', marginBottom: 24 }, title: { color: '#0F172A', fontSize: 30, fontWeight: '800', marginBottom: 28 }, label: { color: '#334155', fontSize: 14, fontWeight: '600', marginBottom: 8 }, input: { backgroundColor: '#FFF', borderColor: '#CBD5E1', borderRadius: 10, borderWidth: 1, fontSize: 16, padding: 14 }, help: { color: '#64748B', fontSize: 13, lineHeight: 19, marginTop: 10 }, button: { alignItems: 'center', backgroundColor: '#2563EB', borderRadius: 10, marginTop: 22, padding: 15 }, buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' }, success: { color: '#15803D', marginTop: 12, textAlign: 'center' }, languageLabel: { color: '#334155', fontSize: 14, fontWeight: '600', marginTop: 28 }, languageRow: { flexDirection: 'row', gap: 10, marginTop: 10 }, languageButton: { borderColor: '#CBD5E1', borderRadius: 8, borderWidth: 1, padding: 10 }, selected: { backgroundColor: '#DBEAFE', borderColor: '#2563EB' }, logout: { alignItems: 'center', borderColor: '#FCA5A5', borderRadius: 10, borderWidth: 1, marginTop: 36, padding: 14 }, logoutText: { color: '#DC2626', fontWeight: '700' } });
