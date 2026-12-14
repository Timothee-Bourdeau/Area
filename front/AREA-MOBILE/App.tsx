import { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { LoginScreen } from './src/screens/LoginScreen';
import { ConfirmScreen } from './src/screens/ConfirmScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WorkflowDetailScreen } from './src/screens/WorkflowDetailScreen';
import { WorkflowListScreen } from './src/screens/WorkflowListScreen';
import { mockWorkflows } from './src/mockData';
import type { Workflow } from './src/types';
import type { Language } from './src/i18n';
import { storage } from './src/storage';
import { api } from './src/api';

type Screen = 'workflows' | 'detail' | 'settings';
type AuthScreen = 'login' | 'register' | 'confirm';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');
  const [language, setLanguage] = useState<Language>('fr');
  const [registeredEmail, setRegisteredEmail] = useState('');
  // Docker Compose exposes the API through Nginx on host port 8081.
  const [serverUrl, setServerUrl] = useState('http://10.0.2.2:8081');
  const [screen, setScreen] = useState<Screen>('workflows');
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [workflows, setWorkflows] = useState(mockWorkflows);

  useEffect(() => {
    storage.getSession().then((session) => { if (session) setAuthenticated(true); });
    storage.getServer().then((value) => {
      // Migrate the previous default so the login screen cannot stay pointed at 8000.
      const next = value === 'http://10.0.2.2:8000' ? 'http://10.0.2.2:8081' : value;
      if (next) setServerUrl(next);
      if (value !== next && next) storage.setServer(next);
    });
    storage.getLanguage().then((value) => { if (value === 'fr' || value === 'en') setLanguage(value); });
  }, []);

  if (!authenticated) {
    return <SafeAreaView style={styles.safeArea}><StatusBar style="dark" />
      {authScreen === 'login' && <LoginScreen language={language} onLogin={async (email, password) => { const result = await api.login(serverUrl, email, password); await storage.setAuth(email, result.token); setAuthenticated(true); }} onRegister={() => setAuthScreen('register')} onOidc={() => setAuthScreen('confirm')} onLanguageChange={() => { const next = language === 'fr' ? 'en' : 'fr'; setLanguage(next); storage.setLanguage(next); }} />}
      {authScreen === 'register' && <RegisterScreen language={language} onBack={() => setAuthScreen('login')} onRegistered={async (email, password) => { await api.register(serverUrl, email, password); setRegisteredEmail(email); setAuthScreen('confirm'); }} />}
      {authScreen === 'confirm' && <ConfirmScreen language={language} email={registeredEmail || 'user@example.com'} onBack={() => setAuthScreen('login')} onContinue={() => setAuthScreen('login')} />}
    </SafeAreaView>;
  }

  const updateWorkflow = (workflow: Workflow) => {
    setWorkflows((current) => current.map((item) => item.id === workflow.id ? workflow : item));
    setSelectedWorkflow(workflow);
  };

  const openWorkflow = (workflow: Workflow) => { setSelectedWorkflow(workflow); setScreen('detail'); };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        {screen === 'workflows' && <WorkflowListScreen workflows={workflows} onOpenWorkflow={openWorkflow} onToggleWorkflow={(workflow, enabled) => updateWorkflow({ ...workflow, enabled })} onOpenSettings={() => setScreen('settings')} />}
        {screen === 'detail' && selectedWorkflow && <WorkflowDetailScreen workflow={selectedWorkflow} onBack={() => setScreen('workflows')} onWorkflowChange={updateWorkflow} />}
        {screen === 'settings' && <SettingsScreen language={language} onLanguageChange={(next) => { setLanguage(next); storage.setLanguage(next); }} onServerChange={(next) => { setServerUrl(next); storage.setServer(next); }} onBack={() => setScreen('workflows')} onLogout={() => { storage.clearSession(); setAuthenticated(false); setAuthScreen('login'); }} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safeArea: { flex: 1, backgroundColor: '#F8FAFC' }, content: { flex: 1 } });
