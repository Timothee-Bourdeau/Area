# AREA Mobile

Client mobile React Native + Expo du projet AREA.

## Démarrage

```bash
npm install
npm start
```

Puis utiliser Expo Go, `npm run android`, ou `npm run web`.

## Construire une APK Android

Après avoir installé et configuré EAS :

```bash
npx eas login
npm run apk
```

Le profil `preview` produit une APK installable directement sur un appareil
Android. Le lien de téléchargement est fourni par EAS à la fin du build.

Le contenu est actuellement un écran de démonstration autonome. Les données
seront remplacées par les appels à l’API du backend quand son contrat sera
disponible.

L’application utilise par défaut `http://10.0.2.2:8081`, qui correspond à
l’API exposée par Docker Compose depuis l’émulateur Android.
