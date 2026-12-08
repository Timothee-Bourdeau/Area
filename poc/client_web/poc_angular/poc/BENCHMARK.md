# Benchmark du POC Angular

## Scénario testé

Le POC affiche deux boutons déplaçables, `+` et `-`. Chaque clic met à jour le
compteur affiché.

| Critère | Résultat du POC |
|---|---|
| Boutons visibles au démarrage | Oui |
| Boutons déplaçables à la souris ou au toucher | Oui |
| Compteur mis à jour après clic | Oui |
| Dépendance réseau | Aucune |
| Persistance | Aucune, état en mémoire |
| Build | `npm run build` |

## Lancer

Depuis la racine du dépôt :

```bash
cd poc/client_web/poc_angular/poc
npm install
npm start
```
