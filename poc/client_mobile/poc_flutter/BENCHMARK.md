# Benchmark du POC Flutter

## Scénario testé

Le POC affiche un bouton `Cliquer`. Chaque clic augmente le compteur affiché.
Le même scénario est utilisé dans le POC React Native et le POC Kotlin/JS.

| Critère | Résultat du POC |
|---|---|
| Bouton visible au démarrage | Réussi |
| Bouton cliquable | Réussi |
| Compteur mis à jour après clic | Réussi |
| Accessibilité du compteur | `Semantics(liveRegion: true)` |
| Dépendance réseau | Aucune |
| Persistance | Aucune, état en mémoire |
| Build | 14.4 secondes |
| Mémoire et FPS mobile | À mesurer sur appareil Android réel |

Les mesures de performance mobile ne sont pas déduites d’un lancement web.
Elles devront être recueillies sur le même téléphone Android que les autres
POC.

## Lancer

```bash
./setup_and_run.sh
```

Le script installe le SDK Flutter si nécessaire et lance un appareil Android,
ou bascule sur le serveur web si aucun appareil n’est connecté.
