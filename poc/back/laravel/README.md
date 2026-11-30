# PoC workflow : Laravel

Workflow, endpoints, règles de validation et cas de test : voir `poc/back/CONTRACT.md`. Comparaison avec les autres stacks : `doc/benchmarks/back/BENCHMARK-BACK.md`.

## Lancer

Prérequis : PHP 8.3 ou plus, Composer, et k6 pour le benchmark. Depuis `poc/back/laravel` :

```bash
scripts/poc.sh setup   # composer install, .env, clé d'application, migrations
scripts/poc.sh test    # pint, phpstan, tests
scripts/poc.sh serve   # API sur http://127.0.0.1:8000 (Ctrl+C)
scripts/poc.sh bench   # serveur sur une base jetable, puis k6
scripts/poc.sh all     # les trois
```

Variables : `PORT`, `WORKERS`, `STAGE_DURATION`, `RESULT_FILE`. Une `STAGE_DURATION` personnalisée écrit dans `benchmark/results/laravel-<durée>.json` (ignoré par git). Un code de sortie 99 de k6 signifie qu'un seuil de latence est dépassé : c'est un résultat, pas une panne.

## Choix propres à Laravel

| Sujet | Choix | Raison |
|---|---|---|
| Mode | API seule (`routes/api.php`, préfixe `/api`) | Le sujet décourage les frameworks full-stack. Le starter kit Inertia reste dans le dépôt mais n'intervient pas |
| Validation | `FormRequest` (`StoreOrderRequest`) avec une règle qui exige un nombre JSON | `"12"` et `true` seraient sinon acceptés par la règle `numeric` |
| Corps trop gros | Middleware `LimitRequestBodySize` : `Content-Length`, puis longueur réelle du corps | Laravel n'a pas de limite de corps JSON native |
| Moteur | `RunContext`, interface `Reaction`, `OrderWorkflow` | Les réactions sont remplaçables dans les tests (`app->bind`) |
| Serveur du benchmark | `php -S` lancé depuis `public/`, 4 workers | `artisan serve` ne transmet pas `DB_DATABASE`, ce qui écrivait dans la mauvaise base |

## Écarts et points à savoir

- JSON mal formé : **422** (le corps est lu comme vide, donc les champs requis manquent). Les trois autres stacks répondent 400, le contrat accepte les deux.
- `currency: null` est rejeté (422). `customer: null` est accepté.
- Journal SQLite par défaut de Laravel, sans WAL : aucun `database is locked` constaté à 100 VUs.
- Le serveur intégré de PHP n'est pas une configuration de production, et OPcache est désactivé en CLI.

## Tests

`tests/Feature/Poc/OrderWorkflowTest.php` et `tests/Unit/Poc/RunContextTest.php` : 38 tests (la suite complète en compte 63, avec ceux du starter kit). Tous les cas du contrat sont couverts avec les mêmes valeurs.

## Benchmark

`benchmark/orders.k6.js` (identique aux autres stacks), résultat brut `benchmark/results/laravel.json`.

Conditions : PHP 8.5.13, Laravel 13.43, k6 2.3.0, SQLite dans `/tmp`, `APP_ENV=production`, `APP_DEBUG=false`, serveur intégré PHP avec `PHP_CLI_SERVER_WORKERS=4`, k6 sur la même machine.

| Palier (tour 1) | avg | p95 | p99 | max |
|---|---|---|---|---|
| 10 VUs | 59 ms | 120 ms | 192 ms | 254 ms |
| 50 VUs | 308 ms | 407 ms | 471 ms | 629 ms |
| 100 VUs | 598 ms | 683 ms | 726 ms | 834 ms |
| Total | 323 ms | 648 ms | 699 ms | 834 ms |

- Tour 1 : 7 532 requêtes en environ 56 s, soit **136 req/s**. Tour 2 : 6 882 requêtes, **124 req/s**, p95 à 100 VUs de 693 ms (contre 683 ms).
- 0 erreur, 100 % des statuts attendus (201 ou 422) aux deux tours.
- Budget `p95 < 300 ms` tenu à 10 VUs seulement. Le débit plafonne autour de 130 req/s : au-delà, la latence monte sans gain de débit.
- Cohérence (base relue après le tour 2) : 6 179 lignes d'audit pour 6 882 requêtes, dont 703 invalides (10 %), donc aucune écriture perdue.
- Les quatre stacks tournent en natif sur la même machine. Ordre de passage : Laravel, Go, Java, NestJS au tour 1, puis l'ordre inverse au tour 2. Machine de travail non dédiée (Discord, Firefox et l'éditeur tournaient, charge moyenne de 3 à 11 sur 4 cœurs) : voir les limites dans `doc/benchmarks/back/BENCHMARK-BACK.md`.
