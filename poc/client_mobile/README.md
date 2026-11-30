# AREA mobile client POC

Three prototypes use the same scenario:

- `poc_react_native` — React Native Web + TypeScript;
- `poc_flutter` — Flutter Web + Dart;
- `poc_kotlin_compose` — Kotlin/JS.

Each prototype displays 100 workflows and supports search, a result counter, enable/disable,
French/English, and a simulated network error.

The comparison is documented in [`docs/benchmark-mobile.md`](../../docs/benchmark-mobile.md).
Each POC has a `setup_and_run.sh` script.

Run the common static check:

```bash
python3 verify_basic.py
```

All three prototypes target the local browser; no Android emulator is required.
