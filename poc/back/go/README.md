# PoC workflow : Go

Workflow, endpoints, règles de validation et cas de test : voir `poc/back/CONTRACT.md`. Comparaison avec les autres stacks : `doc/benchmarks/back/BENCHMARK-BACK.md`.

## Lancer

Prérequis : Go 1.25 ou plus (le script utilise `go` du PATH, sinon `~/.local/opt/go/bin/go`, sinon s'arrête avec le lien https://go.dev/dl/) et k6 pour le benchmark. Tout tourne en natif, sans Docker. Depuis `poc/back/go` :

```bash
scripts/poc.sh setup   # go mod download + build de bin/server (-trimpath -ldflags="-s -w")
scripts/poc.sh test    # gofmt -l, go vet, go test
scripts/poc.sh serve   # API sur http://127.0.0.1:8000 (Ctrl+C), base dans .data/poc.sqlite
scripts/poc.sh bench   # binaire sur une base jetable (mktemp -d), puis k6
scripts/poc.sh all     # les trois
```

Variables : `PORT`, `STAGE_DURATION`, `RESULT_FILE`. Une `STAGE_DURATION` personnalisée écrit dans `benchmark/results/go-<durée>.json` (ignoré par git). Un code de sortie 99 de k6 signifie qu'un seuil de latence est dépassé : c'est un résultat, pas une panne.

## Choix propres à Go

| Choix | Raison |
|---|---|
| Gin v1.12.0, `gin.New()` + `gin.Recovery()`, mode release | Comparaison à armes égales avec Laravel, Spring Boot et NestJS. Pas de logger par requête (`gin.Default()` en ajoute un) |
| `modernc.org/sqlite` v1.44.3 (Go pur, sans cgo) | Binaire statique, sans dépendance C. Plus lent que SQLite en C. La v1.63 exige Go 1.26 |
| Corps lu en `map[string]json.RawMessage`, montant analysé sur le texte | Aucune conversion implicite : `"12"`, `true`, `null`, `[100]` rejetés |
| Décimales vérifiées avec `math/big.Rat` | Pas d'erreur de flottant : `10.123` rejeté, `49.99` et `999.99` acceptés |
| SQLite : WAL, `synchronous=NORMAL`, `busy_timeout` 10 s | Aucun `database is locked` : 100 requêtes concurrentes testées, et 100 VUs sans erreur |
| Pool `database/sql` limité à **une connexion** (`SetMaxOpenConns(1)`) | SQLite n'accepte qu'un écrivain. Avec le pool illimité par défaut, les requêtes concurrentes se disputaient le verrou et réessayaient avec des attentes croissantes : p99 de 552 ms et pics à 2,6 s à 100 VUs. Avec une connexion, elles font la queue dans l'ordre : p99 de 68 ms et débit multiplié par 1,7. Même choix que Java (pool HikariCP d'une connexion). Testé par `TestOpenUsesASingleConnection` |
| Moteur : interface `Reaction`, `RunContext` à chemins de clés | Un `panic` dans un nœud est converti en échec (500) |

### Ce que Gin apporte

- Routage par méthode et chemin (`GET /up`, `POST /api/poc/orders`), chaîne de middlewares, `gin.Recovery()` (un panic dans un handler donne un 500 au lieu de couper la connexion).
- `c.JSON` pour les réponses, `NoRoute` pour un 404 en JSON (`{"message": "Not found."}`).
- Le middleware `limitBody` (Content-Length, puis `http.MaxBytesReader` sur `c.Request.Body`) s'insère proprement avant le handler.

### Ce qui reste écrit à la main

- **Validation** (`validate.go`) : ni `ShouldBindJSON` ni les tags `binding`. Le binding vers une struct décode avec `encoding/json` : un `amount` en `float64` accepterait `10.123` sans pouvoir distinguer `10.1230` d'un arrondi, et `null` donne la valeur zéro, donc pas de distinction entre « absent » et `null` (requis pour `order_id`, rejeté pour `currency`). Les tags `go-playground/validator` ne vérifient pas les décimales de façon exacte. Gin n'apporte donc pas de gain sûr ici, la validation stricte existante est gardée en entier.
- Les messages 422 au format Laravel, la lecture bornée du corps, le 400 sur JSON mal formé ou non-objet, le mapping des erreurs du moteur vers 500.
- Le moteur de workflow et le store : inchangés.

## Écarts et points à savoir

- JSON mal formé ou corps qui n'est pas un objet : **400** (Laravel répond 422, le contrat accepte les deux).
- `1e3` écrit comme nombre JSON vaut 1000 et est accepté. La chaîne `"1e3"` est rejetée.
- `currency: null` est rejeté (422). `customer: null` est accepté.
- Les longueurs sont comptées en caractères (runes). Le `$` des regex Go ne tolère pas de `\n` final dans `order_id`.
- 413 : middleware Gin, `Content-Length` testé d'abord, puis lecture bornée par `http.MaxBytesReader` (corps en morceaux). La réponse ferme la connexion.
- Route inconnue : 404 en JSON (`{"message": "Not found."}`). Gin répond 404 aussi pour une mauvaise méthode (`HandleMethodNotAllowed` est désactivé par défaut).
- Le serveur n'a pas de `ReadTimeout` complet (seulement `ReadHeaderTimeout`) : un client lent sur le corps garde sa connexion.

## Tests
`internal/httpapi/handler_test.go` (routeur Gin réel via `httptest`, une base SQLite temporaire par test) et `internal/workflow/workflow_test.go`. Tous les cas du contrat sont couverts avec les mêmes valeurs. En plus : 100 écritures concurrentes (100 lignes d'audit), `order_id` à `null`, en nombre, avec `\n` final ou non ASCII, corps non-objet, `panic` dans un nœud converti en échec, corps de plus de 1 Mo et invalide (413 passe avant la validation), 404 en JSON.

## Benchmark
`benchmark/orders.k6.js` (identique aux autres stacks), résultat brut `benchmark/results/go.json`.

Conditions : Go 1.25.14, Gin v1.12.0 (mode release, `gin.New()` + `Recovery`), binaire natif (`-trimpath -ldflags="-s -w"`), un seul processus avec `GOMAXPROCS` par défaut (4), `modernc.org/sqlite` v1.44.3, journal WAL, `synchronous=NORMAL`, `busy_timeout` 10 s, base jetable dans un dossier temporaire, k6 en local sur `127.0.0.1`.

| Palier (tour 1) | avg | p95 | p99 | max |
|---|---|---|---|---|
| 10 VUs | 2 ms | 7 ms | 12 ms | 35 ms |
| 50 VUs | 7 ms | 19 ms | 28 ms | 69 ms |
| 100 VUs | 15 ms | 44 ms | 68 ms | 186 ms |
| Total | 9 ms | 30 ms | 53 ms | 186 ms |

- Tour 1 : 257 467 requêtes en environ 55 s, soit **4680 req/s**. Tour 2 : 286 392 requêtes, **5205 req/s**, p95 à 100 VUs de 44 ms (contre 44 ms).
- 0 erreur, 100 % des statuts attendus (201 ou 422) aux deux tours.
- Budget `p95 < 300 ms` tenu partout, avec le meilleur débit des quatre stacks aux deux tours et une queue courte (p99 de 67 à 68 ms, maximum de 157 à 186 ms à 100 VUs).
- Ces chiffres supposent le pool SQLite à une connexion (voir « Choix propres à Go »). Avec le pool illimité par défaut, le même code donnait 2 854 req/s, un p99 de 552 ms et des pics à 2,6 s à 100 VUs.
- Les quatre stacks tournent en natif sur la même machine. Ordre de passage : Laravel, Go, Java, NestJS au tour 1, puis l'ordre inverse au tour 2. Machine de travail non dédiée (Discord, Firefox et l'éditeur tournaient, charge moyenne de 3 à 11 sur 4 cœurs) : voir les limites dans `doc/benchmarks/back/BENCHMARK-BACK.md`.
