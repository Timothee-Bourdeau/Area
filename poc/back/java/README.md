# PoC workflow : Java (Spring Boot)

Workflow, endpoints, règles de validation et cas de test : voir `poc/back/CONTRACT.md`. Comparaison avec les autres stacks : `doc/benchmarks/back/BENCHMARK-BACK.md`.

## Lancer

Prérequis : un JDK 21 ou plus (celui du `PATH`, de `JAVA_HOME`, ou `~/.local/opt/jdk`) et k6 pour le benchmark. Maven n'est pas nécessaire : `./mvnw` (Maven Wrapper) télécharge Maven 3.9.16 au premier lancement. Depuis `poc/back/java` :

```bash
scripts/poc.sh setup   # ./mvnw package (jar dans target/)
scripts/poc.sh test    # compile avec -Xlint:all -Werror, puis les tests
scripts/poc.sh serve   # API sur http://127.0.0.1:8000 (Ctrl+C), base et log dans .data/
scripts/poc.sh bench   # jar en natif sur une base jetable, puis k6
scripts/poc.sh all     # les trois
```

Variables : `PORT`, `STAGE_DURATION`, `RESULT_FILE`. Une `STAGE_DURATION` personnalisée écrit dans `benchmark/results/java-<durée>.json` (ignoré par git). Un code de sortie 99 de k6 signifie qu'un seuil de latence est dépassé : c'est un résultat, pas une panne.

## Choix propres à Java

| Sujet | Choix | Raison |
|---|---|---|
| Framework | Spring Boot 3.5.6, `starter-web` (Tomcat) et `starter-jdbc`, Java 21, Maven (via `./mvnw`) | Pile Java la plus répandue pour une API. Un thread par requête |
| Accès SQL | `JdbcTemplate`, paramètres liés, `sqlite-jdbc` 3.50.3.0 | Pas d'ORM : on mesure le framework web |
| Pool SQLite | HikariCP à **une seule connexion** | SQLite n'accepte qu'un écrivain : les requêtes font la queue dans le pool au lieu de se disputer le verrou, donc aucun `database is locked` |
| Journal | WAL, `synchronous=NORMAL`, `busy_timeout` 30 s | Filet de sécurité si un autre processus ouvre le fichier |
| Validation JSON | Corps lu en `JsonNode`, types vérifiés à la main | Jackson convertit `"12"` en nombre quand il remplit un objet, ce qui est interdit ici |
| Décimales | `BigDecimal` exact, exposants bornés | `10.123` jamais arrondi, `1e999999999` rejeté sans calcul coûteux |
| Erreurs | `server.error.include-*` désactivés | Aucune fuite de message, de trace ou de chemin |

## Écarts et points à savoir

- JSON mal formé ou vide : **400** (Laravel répond 422, le contrat accepte les deux). Données après le JSON : 400 aussi.
- Corps JSON qui n'est pas un objet : 422 avec `errors.order_id` et `errors.amount`.
- `1E+3` (un vrai nombre JSON) est accepté et vaut 1000.
- `currency: null` est rejeté (422).
- 413 : un filtre servlet (`BodySizeFilter`) teste `Content-Length`, puis lit au plus 1 Mo + 1 octet si l'en-tête manque. Tomcat « avale » les corps non lus jusqu'à `max-swallow-size` (4 Mo ici). Au-delà, il coupe la connexion et le client peut ne pas voir le 413. Seuls des corps d'environ 1,2 Mo ont été testés.
- `CREATE TABLE IF NOT EXISTS` ne migre pas : une ancienne base de dev (`.data/poc.sqlite`) doit être supprimée.
- 404 et 405 passent par la page d'erreur de Spring (JSON minimal, sans message ni trace).

## Tests

`OrderWorkflowTest`, `FailureSemanticsTest` et `workflow/RunContextTest` : 46 tests. Les tests HTTP démarrent le vrai serveur (`RANDOM_PORT`) et l'appellent avec `java.net.http.HttpClient`, ce qui permet d'envoyer un corps en morceaux. Tous les cas du contrat sont couverts avec les mêmes valeurs. En plus : montants `{}`, `1e999999999`, `0.001`, `1E+3`, corps en morceaux sous la limite (201), corps invalide **et** trop gros (413), échec de la réaction `audit` injecté avec `@MockitoSpyBean`.

## Benchmark

`benchmark/orders.k6.js` (identique aux autres stacks), résultat brut `benchmark/results/java.json`.

Conditions : Temurin 21.0.13.1, Spring Boot 3.5.6, k6 2.3.0, jar lancé en natif (`java -jar`, sans Docker), `-XX:MaxRAMPercentage=75`, JVM par défaut (G1, JIT), 200 threads Tomcat au maximum, pas de préchauffage : le palier à 10 VUs paie le chauffage du JIT.

| Palier (tour 1) | avg | p95 | p99 | max |
|---|---|---|---|---|
| 10 VUs | 10 ms | 25 ms | 38 ms | 156 ms |
| 50 VUs | 23 ms | 59 ms | 94 ms | 223 ms |
| 100 VUs | 22 ms | 56 ms | 84 ms | 266 ms |
| Total | 21 ms | 55 ms | 85 ms | 266 ms |

- Tour 1 : 112 600 requêtes en environ 55 s, soit **2047 req/s**. Tour 2 : 162 577 requêtes, **2955 req/s**, p95 à 100 VUs de 50 ms (contre 56 ms).
- 0 erreur, 100 % des statuts attendus (201 ou 422) aux deux tours.
- Budget `p95 < 300 ms` tenu partout (p99 de 73 à 84 ms, maximum de 169 à 266 ms à 100 VUs). Le jar répond sur `/up` environ 5,5 s après son lancement.
- Pas de préchauffage : le palier à 10 VUs paie le chauffage du JIT. Le débit varie nettement entre les deux tours (2 047 puis 2 955 req/s).
- Les quatre stacks tournent en natif sur la même machine. Ordre de passage : Laravel, Go, Java, NestJS au tour 1, puis l'ordre inverse au tour 2. Machine de travail non dédiée (Discord, Firefox et l'éditeur tournaient, charge moyenne de 3 à 11 sur 4 cœurs) : voir les limites dans `doc/benchmarks/back/BENCHMARK-BACK.md`.
