# POC back AREA

Quatre prototypes font exactement la même chose :

- `laravel` — Laravel 13 + PHP 8.5 ;
- `go` — Gin + Go 1.25 ;
- `java` — Spring Boot 3.5 + Java 21 ;
- `nestjs` — NestJS 11 + Node 24.

Chaque prototype reçoit une commande en JSON (`POST /api/poc/orders`), vérifie ses champs, puis l'enregistre dans une base SQLite : c'est la plus petite AREA possible, une action suivie d'une réaction. Les quatre ont les mêmes tests et sont mesurés avec le même script de charge k6.

La comparaison est documentée dans [`doc/benchmarks/back/BENCHMARK-BACK.md`](../../doc/benchmarks/back/BENCHMARK-BACK.md). Le comportement attendu (routes, règles de validation, cas de test) est décrit dans [`CONTRACT.md`](CONTRACT.md).

## Lancer les projets

Chaque prototype possède un script `scripts/poc.sh`. Depuis la racine du dépôt :

| Stack | Prérequis | Commandes |
|---|---|---|
| Laravel | PHP 8.3+, Composer | `cd poc/back/laravel && scripts/poc.sh setup && scripts/poc.sh serve` |
| Go | Go 1.25+ | `cd poc/back/go && scripts/poc.sh setup && scripts/poc.sh serve` |
| Java | JDK 21+ (Maven est téléchargé par `./mvnw`) | `cd poc/back/java && scripts/poc.sh setup && scripts/poc.sh serve` |
| NestJS | Node 24+, npm | `cd poc/back/nestjs && scripts/poc.sh setup && scripts/poc.sh serve` |

Le serveur écoute sur le port 8000. \
Les deux routes sont `GET /up` (répond 200 quand le serveur est prêt) et `POST /api/poc/orders` :

```bash
curl -s -X POST http://127.0.0.1:8000/api/poc/orders \
  -H "Content-Type: application/json" \
  -d '{"order_id":"ORD-1","amount":50}'
```

Autres commandes du script : `scripts/poc.sh test` (lint et tests) et `scripts/poc.sh bench` (benchmark, nécessite [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)).
