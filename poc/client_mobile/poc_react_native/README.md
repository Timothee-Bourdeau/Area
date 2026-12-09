# React Native Web + TypeScript

Ce prototype AREA présente une interaction minimale : un bouton React Native
cliquable et un compteur de clics.

Lancer `./setup_and_run.sh`. Le script crée si nécessaire le projet Expo, copie
`App.tsx` et installe les dépendances.

Par défaut, il démarre une session native à ouvrir avec **Expo Go** :

```bash
./setup_and_run.sh native
```

Le téléphone et l’ordinateur doivent être sur le même réseau Wi-Fi. Si le QR
code n’est pas joignable, utiliser le tunnel :

```bash
./setup_and_run.sh tunnel
```

Pour tester uniquement dans le navigateur :

```bash
./setup_and_run.sh web
```

Test manuel : cliquer sur `Cliquer` et vérifier que le compteur augmente.
