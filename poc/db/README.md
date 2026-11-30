# Benchmark simple des bases de données – AREA

Ce POC compare **PostgreSQL, MySQL, MariaDB et MongoDB** avec les mêmes données et les mêmes scénarios.

## Bases comparées

| Base | Version testée | Port par défaut |
|---|---:|---:|
| PostgreSQL | 17.12 | 5432 |
| MySQL | 8.4.13 | 3306 |
| MariaDB | 11.4.14 | 3307 |
| MongoDB | 8.3.17 | 27017 |

Chaque conteneur est limité à **2 CPU et 1 Go de RAM**. Les tests sont exécutés l'un après l'autre par le même script Python.

## Données de test

Le script crée le même jeu de données dans chaque base :

- 1 000 utilisateurs ;
- 10 000 workflows ;
- 40 000 nœuds de workflow ;
- 100 000 exécutions ;
- soit 151 000 lignes ou documents.

## Tests réalisés

| Test | Opération mesurée |
|---|---|
| INSERT | Insertion des 151 000 lignes ou documents par lots de 1 000 |
| SELECT | Récupération des workflows d'un utilisateur |
| UPDATE | Activation ou désactivation des workflows d'un utilisateur |
| JOIN | Récupération des workflows et de leurs nœuds |
| CONCURRENCY | SELECT avec 10, 50 puis 100 utilisateurs simultanés |

Pour MongoDB, le JOIN est réalisé avec `$lookup`. Une petite phase de chauffe précède les mesures. Chaque scénario est exécuté cinq fois et le résultat médian est conservé.

Les écritures utilisent un niveau de durabilité comparable : validation de chaque lot côté SQL et attente du journal avec `journal=true` côté MongoDB.

## Lancer le benchmark

```bash
cd poc/db
docker compose up --build --abort-on-container-exit --exit-code-from benchmark benchmark
```

Les résultats complets sont enregistrés dans :

```text
results/results.json
```

Pour supprimer les conteneurs et les données de test :

```bash
docker compose down -v
```

### En cas de ports déjà utilisés

Les ports sont configurables sans modifier le fichier :

```bash
POSTGRES_PORT=15432 \
MYSQL_PORT=13306 \
MARIADB_PORT=13307 \
MONGODB_PORT=17017 \
docker compose up --build --abort-on-container-exit --exit-code-from benchmark benchmark
```

Les ports ne changent pas les connexions internes utilisées par le benchmark.

## Résultats obtenus

### INSERT, SELECT, UPDATE et JOIN

Les valeurs SELECT, UPDATE et JOIN sont des temps de réponse en millisecondes. Une valeur faible est meilleure.

| Base | INSERT total (ms) | SELECT moyen / P95 | UPDATE moyen / P95 | JOIN moyen / P95 | Erreurs |
|---|---:|---:|---:|---:|---:|
| PostgreSQL | 1 897,1 | **0,104 / 0,134** | **0,609 / 0,662** | 1,930 / 2,080 | 0 |
| MySQL | 1 920,6 | 0,164 / 0,183 | 1,937 / 2,818 | **0,300 / 0,328** | 0 |
| MariaDB | 1 345,7 | 0,171 / 0,206 | 0,730 / 1,247 | 0,323 / 0,418 | 0 |
| MongoDB | **707,8** | 0,177 / 0,199 | 0,892 / 1,384 | 0,444 / 0,562 | 0 |

### Concurrence

Le débit est exprimé en transactions par seconde. Une valeur élevée est meilleure.

| Base | 10 utilisateurs | 50 utilisateurs | 100 utilisateurs | P95 à 100 utilisateurs (ms) | Erreurs |
|---|---:|---:|---:|---:|---:|
| PostgreSQL | **8 798,5** | **8 191,7** | **7 596,1** | **19,265** | 0 |
| MySQL | 5 146,2 | 5 051,3 | 5 004,0 | 38,765 | 0 |
| MariaDB | 5 194,1 | 5 078,3 | 4 982,8 | 38,495 | 0 |
| MongoDB | 6 989,2 | 6 612,2 | 6 386,3 | 34,100 | 0 |

Les valeurs P50, P95, P99, le débit et les versions exactes sont disponibles dans `results/results.json`.

## Analyse

- **MongoDB** est le plus rapide pour l'insertion de ce jeu de données.
- **PostgreSQL** est le plus rapide en lecture simple, en modification et sous concurrence.
- **MySQL** est le plus rapide sur la jointure testée, suivi de près par MariaDB.
- Les quatre bases terminent les scénarios sans erreur.

Pour AREA, PostgreSQL reste un choix cohérent : l'application contient beaucoup de relations entre utilisateurs, services, workflows, nœuds et exécutions. Il obtient aussi le meilleur résultat en lecture et sous concurrence dans ce test.

## Limites

Ce POC reste volontairement simple :

- il s'agit d'un benchmark local, pas d'un test de production ;
- le test de concurrence effectue uniquement des lectures SELECT ;
- le CPU et la RAM ne sont pas enregistrés, mais les mêmes limites Docker sont appliquées ;
- les réglages avancés des bases ne sont pas optimisés ;
- MongoDB utilise plusieurs collections et `$lookup` pour rester comparable au modèle SQL ;
- les résultats dépendent de la machine et peuvent varier entre deux exécutions.

Le choix final ne doit donc pas dépendre uniquement du temps d'exécution. Il faut aussi considérer les relations, les transactions, la maintenance, les sauvegardes et les compétences de l'équipe.

## Fichiers

```text
db/
├── benchmark.py          # Génération des données et cinq scénarios
├── docker-compose.yml    # PostgreSQL, MySQL, MariaDB, MongoDB et runner
├── Dockerfile            # Image du runner Python
├── requirements.txt      # Pilotes des bases
├── results/
│   └── results.json      # Résultats complets
└── README.md
```
