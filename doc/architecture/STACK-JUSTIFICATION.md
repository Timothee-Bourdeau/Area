# Justification de la stack technique

## Décision

La stack retenue pour AREA est la suivante :

| Couche | Technologie retenue | Rôle |
|---|---|---|
| Serveur | Go + Gin | API HTTP, authentification, exécution des workflows et intégrations |
| Client web | React + TypeScript + Vite | Interface de création, configuration et suivi des workflows |
| Client mobile | React Native + TypeScript | Suivi mobile des workflows et notifications utilisateur |
| Persistance | PostgreSQL + Prisma | Données métier, relations, migrations et accès typé à la base |

Cette combinaison privilégie une base commune en TypeScript pour les deux
clients, un serveur léger et performant, ainsi qu’une base relationnelle
adaptée aux relations entre utilisateurs, services, workflows, nœuds et
exécutions.

## Critères de choix

Les choix ont été comparés sur les critères suivants :

- performance et consommation de ressources ;
- sécurité et facilité d’application des bonnes pratiques ;
- vitesse de développement ;
- maintenabilité et testabilité ;
- disponibilité des bibliothèques et compétences ;
- compatibilité avec les clients web et mobile ;
- capacité à évoluer vers plusieurs instances du serveur.

Les POC présents dans `poc/` valident le principe et donnent des indications
de build et de fonctionnement. Ils ne constituent pas une mesure de charge de
production : les performances devront être reprises avec un protocole commun
et des données représentatives avant toute décision d’optimisation.

## Serveur : Go + Gin

### Raisons principales

- Go produit un binaire compilé simple à déployer, avec peu de dépendances au
  moment de l’exécution.
- La concurrence native de Go convient aux appels vers plusieurs services et à
  l’exécution de workflows indépendants.
- Le temps de démarrage et la consommation mémoire sont généralement faibles,
  ce qui facilite le déploiement en conteneurs et la montée en charge
  horizontale.
- Le typage statique, les tests intégrés et les outils (`go test`, `go vet`,
  formatage) rendent les régressions faciles à détecter dans la CI.
- Gin fournit le routage, les middlewares et la gestion HTTP nécessaires sans
  imposer une architecture applicative trop lourde.

### Sécurité

Go ne sécurise pas automatiquement l’application. Le serveur devra donc
imposer une validation de schéma, des limites de taille et de délai, une
gestion centralisée des erreurs, des journaux sans secrets et des contrôles
d’autorisation sur chaque workflow. Les dépendances devront être vérifiées dans
la CI.

### Compromis

Gin est volontairement minimal : la structure des modules, la validation, la
documentation OpenAPI, les migrations et l’observabilité doivent être définies
par l’équipe. Cela demande plus de décisions qu’un framework très intégré,
mais évite d’imposer des composants inutiles au moteur de workflow.

## Client web : React + TypeScript + Vite

### Raisons principales

- React dispose d’un écosystème très large pour les formulaires, tableaux,
  tests, accessibilité et visualisation de workflows.
- TypeScript partage les modèles de données et les contrats avec le client
  mobile, ce qui réduit les divergences entre interfaces.
- Vite fournit un démarrage et un rechargement rapide en développement, ainsi
  qu’un build de production simple à déployer comme fichiers statiques.
- Les composants peuvent être testés isolément et réutilisés pour le
  constructeur, le tableau de bord et les écrans d’administration.

### Sécurité et accessibilité

Le client ne doit jamais être considéré comme une frontière de sécurité : les
permissions sont vérifiées par l’API. React permet toutefois d’utiliser des
éléments HTML natifs, des libellés explicites, la navigation clavier et des
tests automatisés d’accessibilité.

### Compromis

React fournit l’interface mais pas toutes les conventions d’une application.
Le routage, la gestion des données serveur, l’état global et la stratégie de
traduction doivent être choisis et documentés. Cette liberté est utile pour
AREA, mais elle impose de limiter les bibliothèques et de conserver des
composants simples.

## Client mobile : React Native + TypeScript

### Raisons principales

- React Native permet de partager les modèles, la validation et une partie de
  la logique avec le client web tout en conservant des composants adaptés au
  mobile.
- TypeScript fournit les mêmes contrats d’API et les mêmes règles de qualité
  que sur le web.
- La communauté et les bibliothèques disponibles couvrent la navigation, le
  stockage local, les notifications et l’accessibilité.
- La cible mobile pourra évoluer vers Android et iOS sans maintenir deux
  applications natives distinctes.
- Le POC React Native Web permet de vérifier rapidement l’écran et les
  interactions depuis un navigateur sans exiger d’émulateur Android pour
  chaque développeur.

### Compromis

React Native ajoute une couche d’exécution et certaines dépendances natives.
Les performances devront être vérifiées sur un téléphone réel pour les listes
importantes, les animations et les notifications. Le code spécifique à
Android ou iOS doit rester isolé derrière des modules clairement identifiés.

## Persistance : PostgreSQL + Prisma

### Raisons principales

- PostgreSQL est adapté aux relations nombreuses et aux transactions :
  utilisateurs, comptes OAuth, services, workflows, nœuds, abonnements et
  exécutions peuvent rester cohérents dans une même base.
- Les contraintes SQL (clés étrangères, unicité, vérifications) protègent les
  invariants même en cas d’erreur applicative.
- Les index, le planificateur et les extensions PostgreSQL permettent de faire
  évoluer les requêtes sans changer de moteur.
- Prisma apporte un schéma lisible, des migrations versionnées et un accès
  typé depuis les outils TypeScript d’administration ou de support.
- Les transactions Prisma permettent d’enregistrer un changement de workflow
  et ses événements de manière atomique.

### Limite importante

Prisma est utilisé pour les composants TypeScript qui accèdent à la base. Le
serveur Go doit utiliser un accès PostgreSQL dédié et partager les migrations
ou le schéma de référence. Une seule source de vérité doit être définie pour
éviter que Prisma et le code Go créent des migrations concurrentes.

## Cohérence d’ensemble

```text
React web                 React Native mobile
       \                    /
        contrats TypeScript / OpenAPI
                    |
              API Go + Gin
                    |
          PostgreSQL + migrations
```

- L’API Go est la seule autorité pour l’authentification, les permissions et
  l’exécution des workflows.
- Les deux clients consomment le même contrat OpenAPI et ne dupliquent pas les
  règles métier sensibles.
- PostgreSQL conserve l’état durable ; une file ou un cache pourra être ajouté
  plus tard sans modifier le modèle fonctionnel principal.
- Les secrets (clés OAuth, mots de passe de base, jetons) restent dans le
  gestionnaire de secrets du déploiement et ne sont jamais livrés aux clients.

## Comparaison synthétique

| Critère | Choix retenu | Bénéfice | Point de vigilance |
|---|---|---|---|
| Performance serveur | Go + Gin | Binaire léger, concurrence efficace | Il faut structurer soi-même les couches applicatives |
| Productivité web | React + TypeScript + Vite | Écosystème et feedback rapide | Trop de bibliothèques peuvent fragmenter l’architecture |
| Partage mobile | React Native + TypeScript | Modèles et compétences partagés | Tester les cas natifs sur appareils réels |
| Cohérence des données | PostgreSQL | Transactions et contraintes relationnelles | Migrations et index doivent être suivis |
| Accès typé aux données | Prisma | Schéma et migrations lisibles | Coordination nécessaire avec le serveur Go |
| Sécurité | API centralisée + SQL contraint | Contrôles regroupés et invariants en base | Les clients restent non fiables par conception |
| Déploiement | Binaire Go + clients statiques/natifs | Déploiements reproductibles | La chaîne mobile reste plus longue à publier |

## Conclusion

Cette stack est cohérente avec AREA parce qu’elle sépare clairement les
responsabilités : Go exécute les workflows, React fournit l’interface web,
React Native couvre le mobile et PostgreSQL garantit la cohérence durable des
données. Elle offre un bon compromis entre performance, sécurité, partage de
compétences et maintenabilité.

Le choix devra être confirmé lors des étapes suivantes avec des tests de charge
du serveur, des tests sur appareil Android/iOS, une vérification d’accessibilité
et un audit des dépendances. Aucun résultat de POC ne doit être présenté comme
une garantie de performance en production.
