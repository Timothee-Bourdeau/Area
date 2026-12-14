import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from '../i18n';
import { t } from '../i18n';

export function ConfirmScreen({ language, email, onContinue, onBack }: { language: Language; email: string; onContinue: () => void; onBack: () => void }) {
  return <View style={styles.container}><Pressable onPress={onBack}><Text style={styles.back}>‹ {t(language, 'back')}</Text></Pressable><Text style={styles.icon}>✉</Text><Text style={styles.title}>{t(language, 'confirmTitle')}</Text><Text style={styles.text}>{t(language, 'confirmText')}:</Text><Text style={styles.email}>{email}</Text><Pressable onPress={onContinue} style={styles.button}><Text style={styles.buttonText}>{t(language, 'continue')}</Text></Pressable></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', padding: 24 }, back: { color: '#2563EB', fontSize: 16, fontWeight: '600', position: 'absolute', top: 24 }, icon: { alignSelf: 'center', fontSize: 46, marginBottom: 20 }, title: { color: '#0F172A', fontSize: 28, fontWeight: '800', textAlign: 'center' }, text: { color: '#64748B', fontSize: 16, marginTop: 16, textAlign: 'center' }, email: { color: '#0F172A', fontSize: 16, fontWeight: '700', marginTop: 8, textAlign: 'center' }, button: { alignItems: 'center', backgroundColor: '#2563EB', borderRadius: 10, marginTop: 28, padding: 15 }, buttonText: { color: '#FFF', fontSize: 16, fontWeight: '700' } });
