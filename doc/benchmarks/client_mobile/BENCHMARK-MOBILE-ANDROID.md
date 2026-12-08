# Benchmark client mobile

## Périmètre

Le POC compare trois solutions pour une interaction mobile minimale : afficher
un bouton, cliquer dessus et mettre à jour un compteur. Le POC Kotlin présent
dans le dépôt s’exécute en Kotlin/JS dans un navigateur afin de pouvoir être
vérifié sans émulateur Android. La cible du produit reste une application
Android Kotlin/Jetpack Compose, conformément au sujet.

Les valeurs sont des évaluations de POC sur une échelle de 1 à 5. Elles ne
remplacent pas des mesures sur téléphone réel et ne permettent pas de conclure
sur une application complète avec réseau, persistance et workflows.

## Comparaison

| | React Native + Expo | Flutter | Kotlin + Jetpack Compose |
|---|---|---|---|
| Langage | TypeScript | Dart | Kotlin |
| Temps de réalisation du POC (min) | 15 | 20 | 25 |
| Performance (/5) | 4 | 5 | 5 |
| Sécurité (/5) | 4 | 4 | 5 |
| Prise en main (/5) | 5 | 4 | 3 |
| Lisibilité (/5) | 5 | 4 | 4 |
| Documentation (/5) | 5 | 5 | 5 |
| Fonctionnalités intégrées (/5) | 4 | 5 | 5 |
| Cible principale | Android et iOS | Android et iOS | Android |
| Vérification réalisée | Navigateur et mobile possible | Navigateur et mobile possible | Kotlin/JS dans le navigateur |

React Native est écarté pour le produit final car le sujet impose d’abord une
application Android et l’équipe souhaite utiliser les outils natifs Android.
Flutter reste une solution cross-platform solide, mais ajoute Dart et son
écosystème. Kotlin/Jetpack Compose est le choix le plus cohérent avec la cible
Android et les outils officiels.

## Conclusion

Stack retenue : **Kotlin + Jetpack Compose + Android Studio**.

Raisons :

- le sujet demande une application Android installable ;
- Compose est l’outil d’interface moderne recommandé pour Android ;
- Kotlin fournit un typage statique et les coroutines pour les appels réseau ;
- Android Studio fournit les previews, le débogage et les tests Compose ;
- l’accès aux API Android, au stockage sécurisé et aux notifications est direct ;
- les performances peuvent être mesurées avec les outils Android et Macrobenchmark.

Limites :

- le POC ne valide pas encore les écrans métier ni l’accès à l’API Django ;
- le développement iOS n’est pas couvert, car il s’agit d’un bonus du sujet ;
- les notes sont indicatives et devront être complétées avec un téléphone
  Android réel.

## Lancer le POC

Pour vérifier la version Kotlin/JS actuelle :

```bash
cd poc/client_mobile/poc_kotlin_compose
./setup_and_run.sh
```

Le test consiste à cliquer sur `Cliquer` et à vérifier que le compteur augmente.
La version Android/Compose devra ensuite être lancée depuis Android Studio sur
un émulateur ou un téléphone Android connecté.
