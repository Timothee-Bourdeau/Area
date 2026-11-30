#!/usr/bin/env bash
set -euo pipefail

if ! command -v java >/dev/null 2>&1; then
  if ! command -v sudo >/dev/null 2>&1; then
    echo 'Java/JDK et Gradle sont requis. sudo est absent, installation manuelle nécessaire.'
    exit 1
  fi
  echo 'Installation de Java 17 et Gradle...'
  sudo apt-get update
  sudo apt-get install -y openjdk-17-jdk
fi

GRADLE_VERSION="8.11.1"
TOOLS_DIR="${AREA_TOOLS_DIR:-$PWD/.tools}"
GRADLE_HOME="$TOOLS_DIR/gradle-$GRADLE_VERSION"
if [ ! -x "$GRADLE_HOME/bin/gradle" ]; then
  command -v curl >/dev/null 2>&1 || { echo 'curl est requis pour télécharger Gradle.'; exit 1; }
  command -v unzip >/dev/null 2>&1 || { echo 'unzip est requis pour installer Gradle.'; exit 1; }
  mkdir -p "$TOOLS_DIR"
  echo "Téléchargement de Gradle $GRADLE_VERSION..."
  curl -fsSL "https://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip" -o "$TOOLS_DIR/gradle.zip"
  unzip -q -o "$TOOLS_DIR/gradle.zip" -d "$TOOLS_DIR"
  rm -f "$TOOLS_DIR/gradle.zip"
fi
"$GRADLE_HOME/bin/gradle" browserDevelopmentRun --continuous
