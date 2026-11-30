#!/usr/bin/env bash
set -euo pipefail

TOOLS_DIR="${AREA_TOOLS_DIR:-$PWD/.tools}"
if command -v flutter >/dev/null 2>&1; then
  FLUTTER_BIN="$(command -v flutter)"
else
  if ! command -v git >/dev/null 2>&1; then
    echo 'Flutter est absent et git est nécessaire pour le télécharger.'
    exit 1
  fi
  echo "Flutter absent : téléchargement local dans $TOOLS_DIR/flutter"
  mkdir -p "$TOOLS_DIR"
  if [ ! -x "$TOOLS_DIR/flutter/bin/flutter" ]; then
    git clone --depth 1 --branch stable https://github.com/flutter/flutter.git "$TOOLS_DIR/flutter"
  fi
  FLUTTER_BIN="$TOOLS_DIR/flutter/bin/flutter"
fi

"$FLUTTER_BIN" --version
echo '[1/4] Installation des dépendances Flutter...'
"$FLUTTER_BIN" pub get
echo '[2/4] Dépendances installées.'
if [ ! -d android ]; then
  echo '[3/4] Génération des fichiers Android du projet Flutter.'
  "$FLUTTER_BIN" create --platforms=android .
else
  echo '[3/4] Fichiers Android déjà présents.'
fi
echo '[4/4] Recherche d’un appareil Android...'
"$FLUTTER_BIN" devices
if "$FLUTTER_BIN" devices | grep -qE 'android|mobile'; then
  echo 'Appareil Android détecté : lancement mobile.'
  "$FLUTTER_BIN" run
else
  echo 'Aucun appareil Android détecté.'
  echo 'Lancement de secours sur le serveur web Flutter pour éviter les dépendances CMake/Ninja.'
  if [ ! -d web ]; then
    "$FLUTTER_BIN" create --platforms=web .
  fi
  echo 'Ouvre ensuite l’URL affichée dans ton navigateur.'
  echo 'Attention : ce lancement valide le comportement fonctionnel, pas les mesures Android (APK, RAM Android, FPS Android).'
  "$FLUTTER_BIN" run -d web-server --web-port 8080
fi
