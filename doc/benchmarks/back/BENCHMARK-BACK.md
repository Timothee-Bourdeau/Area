# Choix de la stack back

## Décision

**Le back d'AREA sera écrit en Go, avec le framework Gin.**

### Pourquoi

- **Performance mesurée :** à travail égal (même contrat, mêmes tests, même script k6, même machine, tout en natif), Go a le meilleur débit aux deux tours (4 680 et 5 205 req/s, soit 1,8 à 2,8 fois Java et NestJS) et les pics de latence les plus faibles à 100 utilisateurs simultanés (157 à 186 ms). Le serveur d'AREA devra faire tourner des hooks en continu en plus de l'API : une marge de performance et une latence stable comptent.
- **Sécurité des entrées :** le PoC Go passe tous les tests de sécurité du contrat (montants et `order_id` hostiles, corps de plus de 1 Mo avec et sans `Content-Length`, texte injecté stocké sans être interprété, aucune fuite de la cause d'une erreur dans les réponses 500).
- **Déploiement simple :** un binaire statique, sans runtime à installer, qui répond en moins d'une seconde après son lancement (Java en met environ 5,5).
- **Concurrence native :** les goroutines permettent de faire tourner les hooks en arrière-plan dans le même processus que l'API, sans outil supplémentaire.

### Ce que ce choix coûte

- **Validation écrite à la main :** le binding de Gin ne distingue pas un champ absent d'un `null` et ne vérifie pas les décimales de façon exacte. La validation stricte du PoC est du code écrit à la main (109 lignes), là où Laravel et NestJS ont des règles déclaratives. AREA aura beaucoup de paramètres d'actions et de réactions à valider : il faudra une couche de validation réutilisable.
- **Plus de code :** pour le même travail, le PoC Go fait 616 lignes, contre 477 pour NestJS et 356 pour Laravel.
- **Réglages à connaître :** le pool de connexions de `database/sql` est illimité par défaut. Mal réglé, il divisait le débit par 1,7 et produisait des pics à 2,6 s avec SQLite. Ce type de réglage devra être documenté pour la base retenue.

### Ce qui reste à vérifier

Le PoC ne couvre pas ces besoins d'AREA. Ils sont à valider en Go avant le MVP :

- OAuth2 et OpenID Connect (connexion des utilisateurs et accès délégué aux services) ;
- la description OpenAPI servie par le serveur, et un test qui vérifie qu'elle correspond à l'implémentation ;
- l'exécution des hooks en arrière-plan, avec déduplication des événements et reprise après redémarrage ;
- le pilote de la base retenue dans `doc/benchmarks/db/` (le PoC utilise SQLite).

## Comparaison

Même contrat (`poc/back/README.md`, workflow minimal `trigger → audit`), mêmes cas de test, même script k6 (`benchmark/orders.k6.js`, identique dans chaque dossier, vérifié avec `diff`). Les quatre stacks utilisent un framework et tournent **en natif**, sans Docker, sur la même machine. Détails de chaque PoC : `poc/back/<stack>/README.md`.

### Résultats mesurés

Deux tours, valeurs « tour 1 / tour 2 ». Ordre de passage : Laravel, Go, Java, NestJS au tour 1, puis l'ordre inverse au tour 2, pour qu'aucune stack ne soit toujours mesurée quand la machine est la plus chargée.

| | Laravel | Go | Java | NestJS |
|---|---|---|---|---|
| Version | PHP 8.5.13, Laravel 13.43 | Go 1.25.14, Gin 1.12.0 | Java 21, Spring Boot 3.5.6 | Node 24, NestJS 11.2 |
| Lancement | `php -S`, 4 workers | binaire, 1 processus (4 cœurs) | `java -jar`, Tomcat (200 threads max) | `node dist/main.js`, 1 processus (1 cœur) |
| SQLite | PDO | `modernc.org/sqlite` (Go pur), pool d'une connexion | `sqlite-jdbc`, pool d'une connexion | `node:sqlite`, synchrone |
| Débit moyen (req/s) | 136 / 124 | 4 680 / 5 205 | 2 047 / 2 955 | 1 667 / 2 237 |
| p95 à 10 VUs (ms) | 120 / 146 | 7 / 3 | 25 / 20 | 13 / 7 |
| p95 à 50 VUs (ms) | 407 / 407 | 19 / 20 | 59 / 27 | 38 / 22 |
| p95 à 100 VUs (ms) | 683 / 693 | 44 / 44 | 56 / 50 | 64 / 42 |
| p99 à 100 VUs (ms) | 726 / 731 | 68 / 67 | 84 / 73 | 121 / 68 |
| Maximum à 100 VUs (ms) | 834 / 780 | 186 / 157 | 266 / 169 | 1 852 / 1 492 |
| Erreurs / statuts inattendus | 0 | 0 | 0 | 0 |
| Budget `p95 < 300 ms` | tenu à 10 VUs seulement | tenu partout | tenu partout | tenu partout |
| Démarrage jusqu'au premier 200 | moins de 1 s | moins de 1 s | environ 5,5 s | moins de 1 s |
| Tests (HTTP + unitaires) | 38 (63 avec ceux du starter kit) | 24 fonctions de test | 46 | 42 |
| Lignes de code (hors tests / tests) | 356 / 186 | 616 / 499 | 634 / 371 | 477 / 300 |

Les lignes de code incluent commentaires et lignes vides. Celles de Laravel ne comptent que les fichiers du PoC (pas le framework).

Résultats bruts : `poc/back/<stack>/benchmark/results/<stack>.json` (tour 1) et `<stack>-run2.json` (tour 2, ignoré par git).

### Ce que ces chiffres ne disent pas

- **Laravel tourne sur le serveur de développement PHP** (`php -S`), sans OPcache en CLI. Ce n'est pas une configuration de production : avec PHP-FPM, FrankenPHP ou Octane l'écart serait plus faible. L'écart avec les autres stacks (facteur 12 à 42 en débit) ne se généralise pas tel quel.
- **Go a le meilleur débit aux deux tours** (4 680 et 5 205 req/s), soit 1,8 à 2,8 fois Java et NestJS selon le tour (1 667 à 2 955 req/s).
- **Les p95 à 100 VUs sont proches entre Go, Java et NestJS** : 42 à 64 ms selon la stack et le tour. Laravel est à 683 à 693 ms.
- **Les queues de distribution diffèrent** : Go a le maximum le plus bas à 100 VUs (157 à 186 ms), Java est juste derrière (169 à 266 ms), NestJS a des pics isolés à 1,5 à 1,9 s.
- **Le pool de connexions SQLite décide en grande partie du résultat.** Avec le pool illimité par défaut de `database/sql`, Go plafonnait à 2 854 req/s avec un p99 de 552 ms et des pics à 2,6 s : les requêtes se disputaient l'unique verrou d'écriture de SQLite. Limité à une connexion, le même code passe à 4 950 req/s et un p99 de 71 ms (essai fait deux fois de suite, dans les mêmes conditions). Java avait déjà un pool d'une connexion et NestJS n'a qu'un thread : les quatre stacks sont maintenant réglées de la même façon.
- **NestJS n'utilise qu'un seul cœur**, alors que Go et Java en utilisent quatre. Ajouter des processus Node (`cluster`) ne servirait pas ici, puisque SQLite n'accepte qu'un écrivain.
- **SQLite avec un seul écrivain** limite tous les PoC. Le PoC ne compare pas les bases de données entre elles (c'est le travail du comparatif de persistance).
- **Deux tours seulement**, sur une machine de travail non dédiée (Discord, Firefox et l'éditeur tournaient, charge moyenne de 3 à 11 sur 4 cœurs). k6 partage les cœurs avec le serveur. Le débit de Java varie de 2 047 à 2 955 req/s entre les deux tours. Pour une défense, il faudrait au moins trois tours par stack sur une machine au repos.
- Non mesuré : mémoire, OpenAPI, authentification.

### Ce qui est ressorti pendant la construction

- **Java (Jackson)** convertit `"12"` en nombre par défaut, ce qui est interdit ici. Il a fallu valider le type à la main sur le JSON brut.
- **Go (`database/sql`)** : le pool de connexions est illimité par défaut, ce qui ne convient pas à SQLite (voir plus haut). Il faut le régler explicitement (`SetMaxOpenConns(1)`).
- **Go (Gin)** : le binding automatique (`ShouldBindJSON`) et les tags `go-playground/validator` ne distinguent pas un champ absent d'un `null`, et ne vérifient pas les décimales de façon exacte. La validation est donc restée écrite à la main (109 lignes). Gin apporte le routage, les middlewares, `Recovery` et les réponses JSON.
- **NestJS (`class-validator`)** : `@IsNumber({ maxDecimalPlaces: 2 })` lève une `TypeError`, donc un 500, sur un montant comme `1e-7`. Le test de montants limites l'a révélé, et il a fallu remplacer la règle par un contrôle maison.
- **NestJS 12** (dernière version stable) est ESM seulement et ne compile pas avec la chaîne Jest/ts-jest en CommonJS du PoC : le PoC utilise la 11.
- **NestJS et `better-sqlite3`** : avec npm 11, le script d'installation natif ne s'exécute pas par défaut. Le PoC utilise `node:sqlite`, intégré à Node 24 mais encore en « release candidate ».
- **Go** : la dernière version de `modernc.org/sqlite` exige Go 1.26 ; le PoC utilise la v1.44.3 pour Go 1.25.
- **Java** : Maven n'est pas nécessaire sur la machine, le Maven Wrapper (`./mvnw`) télécharge Maven 3.9.16.
- **Laravel** : `artisan serve` ne transmet pas `DB_DATABASE` au serveur, ce qui a fait écrire la première mesure dans la mauvaise base. Le script lance `php -S` directement.
- **Tomcat (Java)** a ses propres limites de lecture du corps (`max-swallow-size`) : un corps bien supérieur à 4 Mo peut couper la connexion avant le 413. Seuls des corps d'environ 1,2 Mo ont été testés.

### Limites communes aux quatre PoC

- La limite de 1 Mo est appliquée par l'application. En production, le proxy inverse doit aussi l'appliquer (par exemple `client_max_body_size 1m` avec nginx).
- Pas d'idempotence : deux requêtes avec le même `order_id` créent deux runs. Pas d'authentification ni de limitation de débit.
