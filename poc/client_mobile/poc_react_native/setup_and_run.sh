#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-native}"

command -v node >/dev/null || { echo 'Node.js est requis.'; exit 1; }
command -v npm >/dev/null || { echo 'npm est requis.'; exit 1; }
echo "Node: $(node --version)"
if [ ! -d AreaMobileWeb ]; then
  echo 'Projet web absent : génération du projet Expo/React Native Web.'
  npx --yes create-expo-app@latest AreaMobileWeb --template blank-typescript
fi
cp App.tsx AreaMobileWeb/App.tsx
cd AreaMobileWeb
npm install
npx expo install react-dom react-native-web @expo/metro-runtime

case "$MODE" in
  native)
    echo 'Mode téléphone : installe Expo Go puis scanne le QR code affiché par Expo.'
    echo 'Le téléphone et le PC doivent être sur le même réseau Wi-Fi.'
    npx expo start --lan
    ;;
  tunnel)
    echo 'Mode tunnel : utile si le téléphone ne peut pas joindre le réseau local.'
    npx expo start --tunnel
    ;;
  web)
    echo 'Mode navigateur web.'
    npx expo start --web
    ;;
  *)
    echo "Usage : $0 [native|tunnel|web]"
    exit 2
    ;;
esac
