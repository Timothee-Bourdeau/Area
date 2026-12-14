import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { Workflow } from '../types';

type Props = { workflows: Workflow[]; onOpenWorkflow: (workflow: Workflow) => void; onToggleWorkflow: (workflow: Workflow, enabled: boolean) => void; onOpenSettings: () => void };

export function WorkflowListScreen({ workflows, onOpenWorkflow, onToggleWorkflow, onOpenSettings }: Props) {
  return <ScrollView contentContainerStyle={styles.container}>
    <View style={styles.header}><View><Text style={styles.eyebrow}>AREA MOBILE</Text><Text style={styles.title}>Mes workflows</Text></View><Pressable onPress={onOpenSettings} accessibilityLabel="Ouvrir les paramètres"><Text style={styles.settings}>⚙</Text></Pressable></View>
    <Text style={styles.subtitle}>Active, désactive et consulte tes automatisations.</Text>
    <View style={styles.summary}><Text style={styles.summaryLabel}>Workflows actifs</Text><Text style={styles.summaryValue}>{workflows.filter((workflow) => workflow.enabled).length}</Text></View>
    {workflows.map((workflow) => <Pressable key={workflow.id} onPress={() => onOpenWorkflow(workflow)} style={styles.card}>
      <View style={styles.cardHeader}><View style={styles.icon}><Text style={styles.iconText}>{workflow.service.charAt(0)}</Text></View><View style={styles.cardTitle}><Text style={styles.name}>{workflow.name}</Text><Text style={styles.service}>{workflow.service}</Text></View><Switch value={workflow.enabled} onValueChange={(enabled) => onToggleWorkflow(workflow, enabled)} /></View>
      <Text style={styles.description}>{workflow.description}</Text><Text style={styles.lastRun}>Dernière exécution · {workflow.lastRun}</Text>
    </Pressable>)}
  </ScrollView>;
}

const styles = StyleSheet.create({ container: { gap: 14, padding: 24 }, header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, eyebrow: { color: '#2563EB', fontSize: 12, fontWeight: '700', letterSpacing: 1.4 }, title: { color: '#0F172A', fontSize: 30, fontWeight: '800', marginTop: 4 }, settings: { color: '#2563EB', fontSize: 26, padding: 8 }, subtitle: { color: '#64748B', fontSize: 16, lineHeight: 23, marginBottom: 4 }, summary: { backgroundColor: '#DBEAFE', borderRadius: 14, padding: 18 }, summaryLabel: { color: '#1E40AF', fontSize: 14, fontWeight: '600' }, summaryValue: { color: '#1D4ED8', fontSize: 30, fontWeight: '800', marginTop: 4 }, card: { backgroundColor: '#FFF', borderColor: '#E2E8F0', borderRadius: 16, borderWidth: 1, padding: 16 }, cardHeader: { alignItems: 'center', flexDirection: 'row' }, icon: { alignItems: 'center', backgroundColor: '#E0E7FF', borderRadius: 12, height: 42, justifyContent: 'center', width: 42 }, iconText: { color: '#4338CA', fontSize: 18, fontWeight: '800' }, cardTitle: { flex: 1, marginLeft: 12 }, name: { color: '#0F172A', fontSize: 16, fontWeight: '700' }, service: { color: '#64748B', fontSize: 13, marginTop: 3 }, description: { color: '#475569', fontSize: 14, lineHeight: 20, marginTop: 14 }, lastRun: { color: '#94A3B8', fontSize: 12, marginTop: 12 } });
