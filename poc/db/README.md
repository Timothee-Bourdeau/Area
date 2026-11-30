# POC db AREA

## Lancer le benchmark

```bash
cd poc/db
docker compose up --build
```

Les résultats complets sont enregistrés dans :

```text
results/results.json
```

Pour supprimer les conteneurs et les données de test :

```bash
docker compose down -v
```

La comparaison est documentée dans [`doc/benchmarks/db/BENCHMARK-DB.md`](../../doc/benchmarks/db/BENCHMARK-DB.md).
