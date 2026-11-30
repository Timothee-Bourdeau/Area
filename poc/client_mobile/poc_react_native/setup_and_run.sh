#!/usr/bin/env bash
set -euo pipefail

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
npx expo start --web
