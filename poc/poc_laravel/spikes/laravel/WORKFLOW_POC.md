# PoC workflow : Laravel

Preuve mesurable de performance et de sécurité sur un workflow minimal. Ce n'est pas l'API AREA.

## Ce que fait le PoC

`POST /api/poc/orders` démarre un workflow fixe :

```
trigger ─ validation ─ condition(amount >= 1000) ─┬─ priority : audit ─ notification (queue "priority")
                                                  └─ standard : audit ─ notification (queue "standard")
```

| Nœud | Rôle | Code |
|---|---|---|
| trigger | Données de la requête : `order_id`, `amount`, `currency`, `customer` | `StoreOrderRequest` |
| validation (réaction 1) | Revérifie le montant dans le moteur (un hook ne passe pas par la requête HTTP) | `Reactions/ValidateOrder` |
| condition | `amount >= POC_PRIORITY_THRESHOLD` (1000) donne `priority`, sinon `standard` | `AmountCondition` |
| audit (réaction 2) | Écrit une ligne dans `audit_events` avec la branche prise | `Reactions/WriteAuditEvent` |
| notification (réaction 3) | Met un job `SendOrderNotification` dans la file `priority` ou `standard` (le job écrit seulement un log) | `Reactions/QueueNotification` |

Les trois réactions sont donc exécutées sur chaque branche. La branche décide de la file et de la valeur enregistrée.

Les valeurs passent d'un nœud à l'autre par chemin de clé (`trigger.amount`, `condition.branch`) via `RunContext`. Une clé absente lève une erreur, il n'y a pas de valeur par défaut.

## Décisions sur les points non spécifiés

| Sujet | Décision |
|---|---|
| Seuil | `>= 1000` va en `priority` (1000 pile est prioritaire) |
| Montant valide | Nombre JSON, `> 0`, `<= 1 000 000`, au plus 2 décimales. Les chaînes (`"12"`, `"1e3"`), booléens, `null` et tableaux sont rejetés, pas convertis |
| Échec d'un nœud | Le run s'arrête au nœud en échec. Les nœuds déjà exécutés ne sont **pas** annulés (pas de transaction globale). Réponse 500 avec `failed_node`, sans la cause |
| Règle métier violée dans le moteur | 422, sans détail interne |
| Corps > 1 Mo | 413, avant toute validation |
| Champs inconnus | Ignorés, jamais enregistrés (pas de mass assignment) |

## Lancer

```bash
composer install
php artisan migrate
php artisan test                 # tests HTTP et unitaires
vendor/bin/pint --test           # lint
vendor/bin/phpstan analyse --memory-limit=1G
```

## Preuves de sécurité (tests)

Fichiers : `tests/Feature/Poc/OrderWorkflowTest.php`, `tests/Unit/Poc/WorkflowPartsTest.php`.

| Risque | Test |
|---|---|
| Montant invalide (0, négatif, chaîne, null, booléen, tableau, > max, 3 décimales, 1e30) | 12 cas, tous 422, aucune ligne d'audit, aucun job |
| `order_id` hostile (SQL, HTML, espaces, trop long, tableau) | 7 cas, tous 422 |
| Texte hostile dans `customer` | Stocké tel quel, `{{ ... }}` non interprété, la table existe toujours |
| Corps > 1 Mo, avec et sans `Content-Length` | 413, rien d'exécuté |
| Corps juste sous la limite | Passe la limite et échoue en validation (422) |
| JSON mal formé | 422, rien d'exécuté |
| Champs injectés (`id`, `is_admin`) | Ignorés |
| Fuite d'erreur interne | Le 500 ne contient ni message de l'exception, ni trace |
| Clé manquante dans le contexte | Erreur explicite |

## Benchmark

Script : `benchmark/orders.k6.js`. Résultat brut : `benchmark/results/laravel.json`.

Conditions : machine 4 cœurs, 14 Go de RAM, PHP 8.5.13, k6 2.3.0, SQLite dans `/tmp`, `APP_ENV=production`, `APP_DEBUG=false`, serveur intégré PHP avec `PHP_CLI_SERVER_WORKERS=4`, k6 sur la même machine. Mix : 45 % priority, 45 % standard, 10 % montants invalides. Trois paliers de 15 s (10, 50, 100 utilisateurs virtuels).

```bash
# Base isolée et serveur (depuis public/, car `artisan serve` ne transmet pas DB_DATABASE)
touch /tmp/poc_bench.sqlite
APP_ENV=production APP_DEBUG=false DB_DATABASE=/tmp/poc_bench.sqlite php artisan migrate --force
cd public && env APP_ENV=production APP_DEBUG=false LOG_LEVEL=error DB_DATABASE=/tmp/poc_bench.sqlite \
  PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
# Dans un autre terminal
k6 run --summary-export=benchmark/results/laravel.json benchmark/orders.k6.js
```

| Palier | avg | p95 | p99 |
|---|---|---|---|
| 10 VUs | 63 ms | 111 ms | 152 ms |
| 50 VUs | 336 ms | 440 ms | 571 ms |
| 100 VUs | 704 ms | 861 ms | 960 ms |
| Total | 358 ms | 784 ms | 900 ms |

- 6 801 requêtes en environ 56 s, soit **122 req/s** en moyenne.
- 0 erreur, 100 % des statuts attendus (201 ou 422).
- Cohérence : 6 106 lignes d'audit et 6 106 jobs pour 6 106 requêtes valides. 695 requêtes invalides ont reçu 422 (environ 10 %).
- Le budget de départ `p95 < 300 ms` est tenu à 10 VUs, **dépassé à 50 et 100 VUs**. Le débit plafonne autour de 120 req/s : au-delà, la latence augmente sans gain de débit.

### Limites à citer en défense

- Le serveur intégré PHP et SQLite ne représentent pas une production. Les chiffres comparent des stacks entre elles à conditions égales, ils ne prédisent pas la charge réelle. Le palier à 100 VUs sature surtout le serveur de développement et l'écriture SQLite (un seul écrivain à la fois).
- k6 et le serveur partagent les 4 cœurs, ce qui pénalise les deux.
- Une seule exécution : à répéter au moins 3 fois avant de citer un chiffre en comparaison.
- Non mesuré : consommation mémoire, démarrage à froid et taille de l'image Docker, ainsi que le traitement des jobs par un worker (seule la mise en file est mesurée).
- La limite de 1 Mo est appliquée par l'application. En production, le proxy inverse doit aussi l'appliquer (par exemple `client_max_body_size 1m` avec nginx).
- Pas d'idempotence : deux requêtes avec le même `order_id` créent deux runs. À traiter avec les hooks.
- Pas d'authentification sur la route, ni de limitation de débit : hors périmètre de ce PoC.
- Laravel est utilisé ici en mode API (`routes/api.php`). Le starter kit Inertia reste dans le dépôt mais n'intervient pas dans ce PoC.

## Pour comparer avec Go et la troisième stack

Reprendre à l'identique : le contrat JSON ci-dessus, les cas de test (montants et `order_id` invalides, corps > 1 Mo, échec d'un nœud), le script `benchmark/orders.k6.js` (seul `BASE_URL` change), la machine et la durée des paliers.
