# PoC workflow : NestJS

Workflow, endpoints, règles de validation et cas de test : voir `poc/back/CONTRACT.md`. Comparaison avec les autres stacks : `doc/benchmarks/back/BENCHMARK-BACK.md`.

## Lancer

Prérequis : Node 24 ou plus, npm, et k6 pour le benchmark. Depuis `poc/back/nestjs` :

```bash
scripts/poc.sh setup   # npm ci + build
scripts/poc.sh test    # tsc --noEmit, eslint, jest
scripts/poc.sh serve   # API sur http://127.0.0.1:8000 (Ctrl+C)
scripts/poc.sh bench   # build de production sur une base jetable, puis k6
scripts/poc.sh all     # les trois
```

Variables : `PORT`, `STAGE_DURATION`, `RESULT_FILE`. Une `STAGE_DURATION` personnalisée écrit dans `benchmark/results/nestjs-<durée>.json` (ignoré par git). Un code de sortie 99 de k6 signifie qu'une limite de latence est dépassée : c'est un résultat, pas une panne.

## Choix propres à NestJS

| Sujet | Choix | Raison |
|---|---|---|
| Framework | NestJS 11.2.12, Express 5, TypeScript 6 strict | La 12.x est ESM seule et ne compile pas avec la chaîne CommonJS Jest + ts-jest du PoC |
| Validation | `class-validator` + `ValidationPipe` (`whitelist: true`), sans conversion implicite | `"12"`, `"1e3"`, `true`, `null`, `[100]` rejetés. `exceptionFactory` produit le 422 `{message, errors}` (Nest répond 400 par défaut) |
| SQLite | `node:sqlite` (intégré à Node 24) | `better-sqlite3` demande une compilation native que npm 11 ne lance pas par défaut. Contrepartie : `node:sqlite` est encore « release candidate » |
| Corps | Parseur de Nest désactivé, `express.json({ limit })` branché à la main | La limite vient de `POC_MAX_BODY_BYTES` et les erreurs du parseur deviennent du JSON |
| Processus | **Un seul processus Node**, pas de `cluster` | Comportement par défaut de Nest. À garder en tête pour la comparaison |
| Journal SQLite | WAL, `synchronous=NORMAL`, `busy_timeout` 10 s | Le pilote est synchrone : jamais deux écritures concurrentes dans un processus, donc pas de `database is locked` |
| Moteur | La réaction `audit` est un provider Nest (`overrideProvider` dans les tests) | Remplacer la réaction par une qui plante est simple |

## Écarts et points à savoir

- **Bug trouvé par les tests :** `@IsNumber({ maxDecimalPlaces: 2 })` lève une `TypeError`, donc un 500, sur `1e-7`. Le PoC utilise un contrôle maison (`Number(x.toFixed(2)) === x`). Le cas `1e-7` est testé.
- JSON mal formé : **400** (Laravel répond 422, le contrat accepte les deux). Corps absent ou non-objet : 422, traité comme un objet vide.
- `currency: null` est rejeté (422).
- 413 : `Content-Length` contrôlé en amont, puis limite du parseur sur les octets reçus (couvre le transfert en morceaux). La connexion est fermée après la réponse.
- Les journaux se limitent à `error` et `warn` quand `NODE_ENV=production`, benchmark compris.

## Tests
`test/order-workflow.spec.ts` (vraie application Nest, supertest, une base SQLite temporaire par test) et `test/run-context.spec.ts` : 42 tests. Tous les cas du contrat sont couverts avec les mêmes valeurs. En plus : montants `1e-7`, `0.001`, `19.99`, et le corps en morceaux envoyé avec `http.request` natif.

## Benchmark
`benchmark/orders.k6.js` (identique aux autres stacks), résultat brut `benchmark/results/nestjs.json`.

Conditions : Node v24.22.3 en natif (`node dist/main.js`, build de production), NestJS 11.2.12, Express 5.2.1, SQLite 3.54.1 embarquée dans `node:sqlite`, k6 2.3.0 sur la même machine. Le pilote SQLite est synchrone : chaque écriture bloque la boucle d'événements.

| Palier (tour 1) | avg | p95 | p99 | max |
|---|---|---|---|---|
| 10 VUs | 7 ms | 13 ms | 18 ms | 71 ms |
| 50 VUs | 22 ms | 38 ms | 50 ms | 224 ms |
| 100 VUs | 40 ms | 64 ms | 121 ms | 1852 ms |
| Total | 26 ms | 51 ms | 81 ms | 1852 ms |

- Tour 1 : 91 739 requêtes en environ 55 s, soit **1667 req/s**. Tour 2 : 123 121 requêtes, **2237 req/s**, p95 à 100 VUs de 42 ms (contre 64 ms).
- 0 erreur, 100 % des statuts attendus (201 ou 422) aux deux tours.
- Budget `p95 < 300 ms` tenu partout avec un seul processus Node. Quelques pics isolés (maximum de 1,5 à 1,9 s à 100 VUs).
- Le pilote SQLite est synchrone : chaque écriture bloque la boucle d'événements, donc la latence d'une requête inclut l'attente des écritures des autres.
- Les quatre stacks tournent en natif sur la même machine. Ordre de passage : Laravel, Go, Java, NestJS au tour 1, puis l'ordre inverse au tour 2. Machine de travail non dédiée (Discord, Firefox et l'éditeur tournaient, charge moyenne de 3 à 11 sur 4 cœurs) : voir les limites dans `doc/benchmarks/back/BENCHMARK-BACK.md`.
