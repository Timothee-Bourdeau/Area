from pathlib import Path
import sys

ROOT = Path(__file__).parent
checks = []

files = {
    "React Native": ROOT / "poc_react_native" / "App.tsx",
    "Flutter": ROOT / "poc_flutter" / "lib" / "main.dart",
    "Kotlin/JS": ROOT / "poc_kotlin_compose" / "src" / "main" / "kotlin" / "Main.kt",
}

for name, path in files.items():
    source = path.read_text()
    checks.extend([
        (f"{name}: fichier présent", path.exists()),
        (f"{name}: bouton cliquable", "Button" in source or "button" in source),
        (f"{name}: compteur de clics", "clicks" in source),
        (f"{name}: gestion d'événement", "onPress" in source or "addEventListener" in source),
    ])

failed = [label for label, ok in checks if not ok]
for label, ok in checks:
    print(f"[{'PASS' if ok else 'FAIL'}] {label}")

if failed:
    print(f"\n{len(failed)} vérification(s) échouée(s).")
    sys.exit(1)
print(f"\nToutes les {len(checks)} vérifications basiques passent.")
