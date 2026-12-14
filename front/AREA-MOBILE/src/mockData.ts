import type { Workflow } from './types';

export const mockWorkflows: Workflow[] = [
  { id: 1, name: 'Sauvegarder mes fichiers', description: 'Copier les nouveaux documents vers mon espace de stockage.', service: 'Google Drive → Dropbox', enabled: true, lastRun: 'Il y a 12 min', executions: [{ id: 1, status: 'success', date: 'Aujourd’hui, 14:32', summary: '1 fichier sauvegardé' }, { id: 2, status: 'success', date: 'Aujourd’hui, 12:05', summary: '3 fichiers sauvegardés' }] },
  { id: 2, name: 'Notifier les erreurs', description: 'Recevoir une notification quand un workflow échoue.', service: 'AREA → Discord', enabled: true, lastRun: 'Il y a 1 h', executions: [{ id: 3, status: 'failed', date: 'Aujourd’hui, 13:18', summary: 'Service Discord indisponible' }] },
  { id: 3, name: 'Trier mes messages', description: 'Déplacer les messages importants dans un dossier dédié.', service: 'Gmail → Gmail', enabled: false, lastRun: 'Hier à 18:42', executions: [] },
];
