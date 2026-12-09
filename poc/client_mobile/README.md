# POC client mobile AREA

Trois prototypes utilisent le même scénario :

- `poc_react_native` — React Native Web + TypeScript ;
- `poc_flutter` — Flutter Web + Dart ;
- `poc_kotlin_compose` — Kotlin/JS.

Chaque prototype affiche un bouton `Cliquer` et un compteur qui augmente après chaque clic.
Le scénario est volontairement minimal afin de comparer le comportement de base des stacks.

La comparaison React Native/Flutter est documentée dans [`doc/benchmarks/client_mobile/BENCHMARK-CROSS-PLATFORM.md`](../../doc/benchmarks/client_mobile/BENCHMARK-CROSS-PLATFORM.md).
Le benchmark de décision Android est dans [`doc/benchmarks/client_mobile/BENCHMARK-MOBILE-ANDROID.md`](../../doc/benchmarks/client_mobile/BENCHMARK-MOBILE-ANDROID.md).
Chaque POC possède un script `setup_and_run.sh`.

Lancer la vérification statique commune :

```bash
python3 verify_basic.py
```

Les trois prototypes ciblent le navigateur local ; aucun émulateur Android n'est nécessaire.
