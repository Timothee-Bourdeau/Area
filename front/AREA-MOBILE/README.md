# AREA Mobile

Client mobile React Native + Expo du projet AREA.

## Démarrage

```bash
npm install
cp .env.example .env
npm start
```

L’URL de l’API est configurée par `EXPO_PUBLIC_API_URL` dans `.env`. Cette
variable est publique et ne doit contenir aucun secret.

Puis utiliser Expo Go, `npm run android`, ou `npm run web`.

## Construire une APK Android

Après avoir installé et configuré EAS :

```bash
npx eas login
npm run apk
```

Le profil `preview` produit une APK installable directement sur un appareil
Android. Le lien de téléchargement est fourni par EAS à la fin du build.
