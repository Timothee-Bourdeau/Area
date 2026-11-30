# POC client mobile AREA

Trois prototypes utilisent le même scénario :

- `poc_react_native` — React Native Web + TypeScript ;
- `poc_flutter` — Flutter Web + Dart ;
- `poc_kotlin_compose` — Kotlin/JS.

Chaque prototype affiche 100 workflows et propose une recherche, un compteur de résultats,
l'activation/désactivation, le français/anglais et une erreur réseau simulée.

La comparaison est documentée dans [`doc/benchmarks/client_mobile/BENCHMARK-MOBILE.md`](../../doc/benchmarks/client_mobile/BENCHMARK-MOBILE.md).
Chaque POC possède un script `setup_and_run.sh`.

Lancer la vérification statique commune :

```bash
python3 verify_basic.py
```

Les trois prototypes ciblent le navigateur local ; aucun émulateur Android n'est nécessaire.
