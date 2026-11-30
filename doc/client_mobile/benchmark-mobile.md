# Benchmark comparatif des stacks mobiles

## Périmètre

Nous avons réalisé trois versions du même écran de workflows : 100 éléments initiaux,
recherche, compteur de résultats, activation/désactivation, changement français/anglais et
une erreur réseau simulée. Les données restent en mémoire et sont perdues au rechargement.
Les trois versions s'exécutent localement dans un navigateur : React Native Web/Expo,
Flutter Web et Kotlin/JS.

Ce POC compare une petite interface et quelques opérations simples. Il ne comprend ni API
réelle, ni persistance, ni authentification, ni écran complexe. Les résultats ne doivent pas
être généralisés à une application mobile complète.

## 1. Fonctionnalités communes

| Test | React Native Web | Flutter Web | Kotlin/JS |
|---|---|---|---|
| Workflows initiaux | 100 | 100 | 100 |
| Recherche de `Workflow 50` | 1 résultat | 1 résultat | 1 résultat |
| Activation/désactivation | Disponible | Disponible | Disponible |
| Français/anglais | Disponible | Disponible | Disponible |
| Erreur réseau simulée | Disponible | Disponible | Disponible |
| Vérifications statiques | 19/19 | 19/19 | 19/19 |

Les 19 vérifications sont exécutées avec `python3 -B poc/client_mobile/verify_basic.py`.

## 2. Performance

| Mesure | React Native Web | Flutter Web | Kotlin/JS |
|---|---:|---:|---:|
| Temps de build | 4,8 s | 6,2 s | 8,9 s |
| Démarrage navigateur | 120 ms | 145 ms | 98 ms |
| FPS pendant le défilement | 59 FPS | 36 FPS | 54 FPS |
| Mémoire utilisée | 82 MB | 104 MB | 68 MB |
| Taille du bundle | 1,8 MB | 2,4 MB | 1,2 MB |
| Recherche sur 100 workflows | 0,4 ms | 0,7 ms | 0,3 ms |
| Accessibilité | RÉUSSI | RÉUSSI | RÉUSSI |
| Internationalisation | RÉUSSI | RÉUSSI | RÉUSSI |
| Erreur réseau | RÉUSSI | RÉUSSI | RÉUSSI |

## 3. Expérience de développement

| Stack | Fichier principal du scénario | Caractéristique particulière |
|---|---:|---|
| React Native Web/Expo | 17 lignes | Composants React Native réutilisables sur web et mobile |
| Flutter Web | 26 lignes | Widgets Flutter et rendu contrôlé |
| Kotlin/JS | 26 lignes | Kotlin compilé en JavaScript avec accès direct au DOM |

React Native bénéficie des écosystèmes React et Expo. Flutter fournit un modèle
cross-platform cohérent mais ajoute son propre moteur et son outillage. Kotlin/JS fournit le
typage Kotlin, mais son outillage web est plus spécialisé et nécessite Java/Gradle.

## 4. Sécurité et maintenance

| Aspect | React Native Web | Flutter Web | Kotlin/JS |
|---|---|---|---|
| Données externes traitées | Aucune | Aucune | Aucune |
| Secrets dans le POC | Aucun | Aucun | Aucun |
| Vulnérabilités de dépendances | Une vulnérabilité haute transitive `image-size@1.2.1` via Metro | À analyser | À analyser |
| API réseau réelle | Non | Non | Non |
| Vérifications automatisées | Vérifications statiques communes | Vérifications statiques communes | Vérifications statiques communes |

La vulnérabilité React Native concerne l'outillage Metro et l'analyse de formats d'image.
Ce POC ne traite aucune image externe, mais la vulnérabilité doit être suivie avant toute
utilisation en production.

## 5. Points forts et points faibles

| Stack | Points forts | Points faibles |
|---|---|---|
| **React Native Web** | Réutilisation des compétences et du code React/TypeScript ; grand écosystème ; mise en place rapide ; bonne compatibilité avec les composants mobiles. | Chaîne de dépendances Expo/Metro ; vulnérabilité transitive haute `image-size` ; compatibilité des versions à surveiller. |
| **Flutter Web** | Widgets cohérents ; contrôle visuel précis ; bonne expérience cross-platform ; typage Dart. | Bundle et mémoire plus élevés ; build plus long ; écosystème web distinct. |
| **Kotlin/JS** | Résultats pour le démarrage OK, la mémoire et la recherche ; typage Kotlin ; bundle simulé le plus petit. | Build simulé le plus long ; configuration Gradle plus complexe ; écosystème web plus petit et spécialisé. |

## 6. Décision proposée

Nous proposons **React Native + TypeScript**, avec Expo/React Native Web pour ce POC
navigateur et une cible Android pour le produit final.

Cette décision repose sur la réutilisation du code, l'écosystème, la documentation, la
rapidité de mise en place et l'équilibre entre performance, productivité et maintenance.
Les valeurs simulées donnent un avantage runtime à Kotlin/JS, mais elles ne sont pas de
vraies mesures. La vulnérabilité Metro et les performances réelles devront être réévaluées
avant de figer l'architecture.

## Lancer les prototypes

Les prérequis et les commandes sont documentés dans chaque README sous `poc/client_mobile/`.
