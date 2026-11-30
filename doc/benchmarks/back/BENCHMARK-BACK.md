# Choix de la stack back

## Décision

**Le back d'AREA sera écrit en Go, avec le framework Gin.**

### Pourquoi

- **Performance :** à travail égal, Go a le meilleur débit (4 680 à 5 205 req/s, soit 1,8 à 2,8 fois Java et NestJS) et les pics de latence les plus faibles à 100 utilisateurs simultanés (moins de 190 ms). Le serveur d'AREA fera tourner des hooks en continu en plus de l'API.
- **Sécurité des entrées :** le PoC Go passe tous les tests de sécurité du contrat (entrées hostiles, corps de plus de 1 Mo, texte injecté jamais interprété, aucune fuite de la cause d'une erreur).
- **Déploiement simple :** un binaire unique, sans runtime à installer, qui démarre en moins d'une seconde (Java en met environ 5,5).
- **Concurrence native :** les goroutines permettent de faire tourner les hooks en arrière-plan dans le même processus que l'API.

### Ce que ce choix coûte

- **Validation à écrire :** Gin ne valide pas assez strictement les types (il ne distingue pas un champ absent d'un `null`). La validation du PoC est écrite à la main (109 lignes), alors que Laravel et NestJS ont des règles déclaratives. AREA aura besoin d'une couche de validation réutilisable.
- **Plus de code :** le PoC Go fait 616 lignes, contre 477 pour NestJS et 356 pour Laravel.
- **Réglages à connaître :** le pool de connexions de Go est illimité par défaut. Avec SQLite, ce réglage divisait le débit par 1,7 et produisait des pics à 2,6 s, jusqu'à ce qu'il soit limité à une connexion.

### Ce qui reste à vérifier avant le MVP

- OAuth2 et OpenID Connect ;
- la description OpenAPI et le test qui vérifie qu'elle correspond au code ;
- les hooks en arrière-plan, avec déduplication des événements ;
- le pilote de la base retenue (voir `doc/benchmarks/db/BENCHMARK-DB.md`).

## Comparaison

Les quatre PoC font la même chose (une commande reçue en HTTP, validée puis enregistrée en base), avec les mêmes tests et le même script de charge k6. Ils tournent en natif, sur la même machine. Le contrat est décrit dans `poc/back/CONTRACT.md`, et chaque PoC a son propre README dans `poc/back/<stack>/`.

La charge monte par paliers de 10, 50 puis 100 utilisateurs simultanés. Valeurs « tour 1 / tour 2 » (l'ordre de passage est inversé au tour 2).

| | Laravel | Go | Java | NestJS |
|---|---|---|---|---|
| Framework | Laravel 13 (PHP 8.5) | Gin 1.12 (Go 1.25) | Spring Boot 3.5 (Java 21) | NestJS 11 (Node 24) |
| Débit moyen (req/s) | 136 / 124 | **4 680 / 5 205** | 2 047 / 2 955 | 1 667 / 2 237 |
| p95 à 100 utilisateurs (ms) | 683 / 693 | 44 / 44 | 56 / 50 | 64 / 42 |
| Maximum à 100 utilisateurs (ms) | 834 / 780 | **186 / 157** | 266 / 169 | 1 852 / 1 492 |
| Erreurs | 0 | 0 | 0 | 0 |
| Démarrage | moins de 1 s | moins de 1 s | environ 5,5 s | moins de 1 s |
| Lignes de code (hors tests) | 356 | 616 | 634 | 477 |

Laravel tourne sur le serveur de développement de PHP, ce qui explique en partie son retard : en production (PHP-FPM ou Octane), l'écart serait plus faible.

Résultats bruts : `poc/back/<stack>/benchmark/results/<stack>.json`.

## Ce que les PoC ont appris

- **Go :** le pool de connexions doit être réglé explicitement, et la validation stricte n'est pas fournie par Gin.
- **Java :** Jackson convertit `"12"` en nombre par défaut, il a fallu valider les types à la main.
- **NestJS :** une règle de `class-validator` (`maxDecimalPlaces`) plante sur certains montants (`1e-7`) et provoque une erreur 500. Les tests l'ont révélé.
- **Laravel :** la validation déclarative est la plus courte à écrire, mais le serveur de développement limite fortement les performances.
