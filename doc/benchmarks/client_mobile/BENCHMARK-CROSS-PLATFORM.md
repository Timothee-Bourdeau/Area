# Benchmark client mobile : React Native et Flutter

## Périmètre

Les deux POC exécutent exactement le même scénario : un bouton `Cliquer` et un
compteur qui augmente après chaque clic. Kotlin n’est pas inclus dans ce
benchmark de décision. Le choix final est React Native, car le client web est
déjà développé avec React et TypeScript.

| Indicateur | React Native + TypeScript + Expo | Flutter + Dart |
|---|---|---|
| Bouton affiché | Réussi | Réussi |
| Clic traité | Réussi | Réussi |
| Compteur mis à jour | Réussi | Réussi |
| Accessibilité | `accessibilityLiveRegion` | `Semantics(liveRegion)` |
| Réseau nécessaire | Non | Non |
| Persistance | Non | Non |

## Évaluation qualitative du POC

| Critère | React Native + Expo | Flutter + Dart |
|---|---:|---:|
| Partage avec le front web | 5/5 | 2/5 |
| Prise en main par l’équipe | 5/5 | 3/5 |
| Simplicité du scénario | 5/5 | 4/5 |
| Accès aux API natives | 4/5 | 4/5 |
| Écosystème disponible | 5/5 | 5/5 |

Ces notes sont des appréciations du POC, pas des mesures de production. Les
mesures Android devront être réalisées sur le même téléphone et avec le même
protocole.

## Décision

Nous retenons **React Native + TypeScript + Expo** : le langage, les modèles,
les habitudes de développement et une partie des composants peuvent être
partagés avec le front web React. Expo simplifie aussi le lancement local et la
production des builds Android et iOS.

## Lancer les POC

```bash
cd poc/client_mobile/poc_react_native
./setup_and_run.sh

cd ../poc_flutter
./setup_and_run.sh
```
