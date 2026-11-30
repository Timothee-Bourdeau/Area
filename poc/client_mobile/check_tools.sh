#!/usr/bin/env bash
set -u

echo '=== Outils disponibles ==='
for tool in node npm flutter java adb gradle; do
  if command -v "$tool" >/dev/null 2>&1; then
    printf '%-8s OK\n' "$tool"
  else
    printf '%-8s MANQUANT\n' "$tool"
  fi
done
echo
echo '=== Appareils Android ==='
if command -v adb >/dev/null 2>&1; then
  adb devices
else
  echo 'adb absent'
fi
