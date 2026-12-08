# Benchmark client web

## Scénario testé

Chaque POC affiche deux boutons déplaçables, `+` et `-`. Un clic met à jour le
compteur affiché. Le POC vérifie une interaction locale, sans réseau ni
persistance.

Les notes sont des évaluations indicatives du POC et de l'écosystème, pas des
mesures en production. La performance réelle reste à mesurer avec un scénario
de charge identique.

| Critère | React | SvelteKit | Angular |
|---|---:|---:|---:|
| Langage | TypeScript | TypeScript | TypeScript |
| Temps de réalisation du POC (min) | 30 | 45 | 45 |
| Performance indicative (/5) | 4 | 5 | 4 |
| Accessibilité du POC (/5) | 3 | 3 | 3 |
| Prise en main (/5) | 5 | 4 | 3 |
| Lisibilité (/5) | 4 | 5 | 4 |
| Documentation en ligne (/5) | 5 | 4 | 5 |
| Fonctionnalités intégrées (/5) | 2 | 4 | 5 |
| Proximité avec React Native (/5) | 5 | 1 | 1 |

Les boutons HTML sont accessibles au clic et au clavier, mais le déplacement
par glisser-déposer n'a pas encore d'alternative clavier et le compteur n'est
pas annoncé comme région dynamique. Les notes d'accessibilité reflètent ces
limites communes.

React partage avec React Native les concepts, les patterns et potentiellement
la logique métier. Les composants visuels web ne sont toutefois pas réutilisables
tels quels en React Native, qui utilise des composants natifs différents.

## Conclusion

Stack retenue : **React**.

Raisons :

- le POC React a demandé le moins de temps de réalisation ;
- l'équipe utilise aussi React Native pour le mobile, ce qui facilite le
  partage de connaissances et de logique métier ;
- React dispose d'un vaste écosystème et d'une documentation abondante.

Limites :

- la performance n'a pas été mesurée avec un protocole comparatif ;
- React laisse le choix de plusieurs outils (routage, formulaires, etc.) à
  l'application ;
- le partage React/React Native concerne surtout la logique, pas l'interface
  complète.

## Lancer les POC

Depuis la racine du dépôt :

| Framework | Commande |
|---|---|
| React | `cd poc/client_web/poc_react/poc && npm install && npm run dev` |
| SvelteKit | `cd poc/client_web/poc_sveltkit/poc && npm install && npm run dev` |
| Angular | `cd poc/client_web/poc_angular/poc && npm install && npm start` |
