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

Nous retenons **React Native + TypeScript + Expo** pour le client mobile.

### Raisons

- partage le langage et les compétences avec le client web React ;
- permet de cibler Android et iOS avec une base de code commune ;
- permet de tester rapidement le POC dans un navigateur et sur un téléphone ;
- fournit un écosystème mature pour la navigation, le réseau, le stockage et
  l’accessibilité ;
- TypeScript sécurise les modèles et les appels vers l’API Django ;
- Expo simplifie le démarrage, les builds et les tests internes.

## Architecture associée

- **UI** : composants React Native ;
- **navigation** : Expo Router ;
- **état serveur** : TanStack Query ;
- **état local** : Zustand ;
- **réseau** : client TypeScript généré depuis OpenAPI Django ;
- **stockage sécurisé** : `expo-secure-store` ;
- **tests** : Jest et React Native Testing Library ;
- **builds** : EAS Build et GitHub Actions.

## Conséquences

- Positives : compétences partagées avec le front web, Android et iOS
  accessibles, développement rapide et écosystème commun.
- Négatives : certaines fonctions natives nécessitent une configuration Expo
  ou un module spécifique ; les performances doivent être vérifiées sur un
  téléphone Android réel.

## Validation restante

- connecter un écran de suivi à l’API Django ;
- tester sur un téléphone Android réel ;
- mesurer le démarrage, la mémoire et le rendu ;
- vérifier l’accessibilité et l’internationalisation.
