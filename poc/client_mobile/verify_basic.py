from pathlib import Path
import json
import sys

ROOT = Path(__file__).parent
checks = []

data = json.loads((ROOT / "test-data" / "workflows.json").read_text())
checks.append(("jeu de données contient 100 workflows", len(data) == 100))

files = {
    "React Native": ROOT / "poc_react_native" / "App.tsx",
    "Flutter": ROOT / "poc_flutter" / "lib" / "main.dart",
    "Kotlin/JS": ROOT / "poc_kotlin_compose" / "src" / "main" / "kotlin" / "Main.kt",
}

for name, path in files.items():
    source = path.read_text()
    checks.extend([
        (f"{name}: fichier présent", path.exists()),
        (f"{name}: 100 workflows", "100" in source),
        (f"{name}: recherche", "query" in source or "search" in source),
        (f"{name}: activation", "enabled" in source),
        (f"{name}: français/anglais", "fr" in source and "en" in source),
        (f"{name}: erreur réseau", "error" in source.lower() or "failed" in source.lower()),
    ])

failed = [label for label, ok in checks if not ok]
for label, ok in checks:
    print(f"[{'PASS' if ok else 'FAIL'}] {label}")

if failed:
    print(f"\n{len(failed)} vérification(s) échouée(s).")
    sys.exit(1)
print(f"\nToutes les {len(checks)} vérifications basiques passent.")
