# ADR 2 : Choix de la stack du client mobile

- Statut : accepté
- Date : 8 décembre 2026

## Contexte

Le sujet impose un client mobile capable de communiquer avec le serveur et de
produire une application Android installable. Le client mobile doit suivre les
workflows, les activer ou les désactiver et afficher leurs résultats. La
construction des workflows reste réservée au client web. Le support iOS est
autorisé comme bonus, mais n’est pas obligatoire.

Un POC de bouton cliquable a été réalisé pour comparer rapidement React Native,
Flutter et Kotlin. Le benchmark détaillé est disponible dans
[BENCHMARK-MOBILE-ANDROID.md](../benchmarks/client_mobile/BENCHMARK-MOBILE-ANDROID.md).

## Options étudiées

- React Native + TypeScript + Expo ;
- Flutter + Dart ;
- Kotlin + Jetpack Compose + Android Studio.

## Décision

Nous retenons **Kotlin + Jetpack Compose + Android Studio** pour le client
mobile Android.

### Raisons

- correspond directement à la cible Android obligatoire du sujet ;
- offre une interface native et un accès direct aux API Android ;
- fournit un outillage officiel pour les previews, le débogage et les tests ;
- permet de mesurer le démarrage et le rendu avec les outils Android ;
- Kotlin est typé, lisible et adapté aux appels réseau asynchrones ;
- la solution évite d’ajouter une couche cross-platform alors qu’iOS est
  optionnel.

## Architecture associée

- **UI** : Jetpack Compose et Material 3 ;
- **navigation** : Jetpack Navigation ;
- **état** : ViewModel et `StateFlow` ;
- **réseau** : Retrofit ou Ktor Client avec le contrat OpenAPI Django ;
- **sérialisation** : Kotlin Serialization ;
- **cache local** : Room ;
- **injection** : Hilt ;
- **tests** : JUnit, tests Compose et Macrobenchmark ;
- **CI** : Gradle Wrapper et GitHub Actions.

## Conséquences

- Positives : application Android native, bonnes performances, outillage
  officiel, accès simple aux fonctions Android et mesures reproductibles.
- Négatives : l’application n’est pas directement disponible sur iOS ; un
  téléphone ou un émulateur Android est nécessaire pour valider l’artefact ;
  l’équipe doit apprendre Kotlin et Compose.

## Validation restante

- créer la version Android Compose du bouton cliquable ;
- connecter un écran de suivi à l’API Django ;
- tester sur un téléphone Android réel ;
- mesurer le démarrage, la mémoire et le rendu ;
- vérifier l’accessibilité et l’internationalisation.
