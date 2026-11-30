# Contrat commun des PoC back

Les quatre PoC (Laravel, Go, Java, NestJS) font exactement la même chose, pour pouvoir comparer les stacks à travail égal. Résultats de la comparaison : `doc/benchmarks/back/BENCHMARK-BACK.md`.

## Ce que fait le PoC

Le PoC simule la plus petite AREA possible : une action déclenche une réaction.

1. Un client envoie une commande en JSON au serveur. C'est l'**action** (le trigger), comme si un hook venait de détecter un événement.
2. Le serveur vérifie les champs de la commande. S'ils sont invalides, il refuse la requête et n'écrit rien.
3. Le serveur exécute la **réaction** (`audit`) : il enregistre la commande dans la table `audit_events`.
4. Le serveur répond avec le résultat de chaque étape.

```
client ──POST /api/poc/orders──> validation ──> trigger ──> audit (écriture SQLite) ──> réponse
```

Ce n'est pas l'API AREA : il n'y a ni utilisateurs, ni services externes, ni condition.

## Les routes

| Route | À quoi elle sert |
|---|---|
| `GET /up` | Répond 200 quand le serveur a démarré. Les scripts l'appellent avant de lancer les mesures |
| `POST /api/poc/orders` | Reçoit une commande et exécute le workflow. C'est la route mesurée par le benchmark |

### Corps de `POST /api/poc/orders`

```json
{ "order_id": "ORD-1", "amount": 49.99, "currency": "EUR", "customer": "Alice" }
```

| Champ | Règle |
|---|---|
| `order_id` | Requis. Lettres, chiffres, `-` et `_`, 64 caractères au plus |
| `amount` | Requis. Un vrai nombre JSON (`"12"` ou `true` sont refusés), supérieur à 0, au plus 1 000 000, au plus 2 décimales |
| `currency` | Optionnel : `EUR` (par défaut), `USD` ou `GBP` |
| `customer` | Optionnel : texte de 120 caractères au plus, ou `null` |
| Autres champs | Ignorés |

### Réponses

| Statut | Cas |
|---|---|
| 201 | Le workflow a réussi. Le corps donne un `run_id` et l'état des deux étapes (`trigger`, `audit`) |
| 422 | Un champ est invalide. Le corps liste les erreurs par champ, et rien n'est écrit |
| 400 ou 422 | Le JSON est mal formé (le code dépend du framework). Rien n'est écrit |
| 413 | Le corps dépasse 1 Mo. Il est refusé avant la validation, et rien n'est écrit |
| 500 | La réaction `audit` a échoué. Le corps indique l'étape en échec, mais jamais la cause technique (message d'erreur, trace, chemin de fichier) : elle va dans les logs |

Exemple de réponse 201 :

```json
{
  "run_id": "3f1c…",
  "status": "completed",
  "nodes": [{ "id": "trigger", "status": "ok" }, { "id": "audit", "status": "ok" }]
}
```

## Règles d'implémentation

- **Moteur :** les étapes se passent les données par chemin de clé (`trigger.amount`). Une clé absente est une erreur, jamais une valeur par défaut. Le workflow s'arrête à la première étape qui échoue.
- **Base :** un fichier SQLite et une table, pour que la mesure compare les frameworks et pas les bases. Requêtes avec paramètres liés uniquement. Pas d'erreur `database is locked` à 100 utilisateurs simultanés.

```sql
CREATE TABLE audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  event TEXT NOT NULL,       -- toujours 'order.received'
  amount NUMERIC NOT NULL,
  payload TEXT,              -- JSON : {"currency": "...", "customer": "..." ou null}
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

- **Configuration :** `PORT` (8000), `DB_PATH` (`./poc.sqlite`), `POC_MAX_AMOUNT` (1000000), `POC_MAX_BODY_BYTES` (1048576).

## Tests communs

Chaque PoC a des tests HTTP automatisés avec ces valeurs.

| Ce qui est testé | Entrées | Attendu |
|---|---|---|
| Commande valide | `amount` à `50`, `0.01`, `49.99`, `1000000` | 201, une ligne en base |
| Montant invalide | `0`, `-10`, `-0.01`, `"abc"`, `"12"`, `"1e3"`, `null`, `true`, `[100]`, `1000000.01`, `10.123`, `1e30`, absent | 422, rien en base |
| `order_id` invalide | absent, vide, 65 caractères, `"ORD 1"`, injection SQL, balise `<script>`, tableau | 422, rien en base |
| Devise | `"XXX"` ou `null` refusés, absente donne `EUR` | 422 ou 201 |
| JSON mal formé | `{"order_id": "ORD-1", "amount": ` | 400 ou 422, rien en base |
| Texte hostile | `customer` contenant du HTML, du SQL et `{{ trigger.amount }}` | 201, texte stocké tel quel, jamais interprété |
| Champs inconnus | `id: 99`, `is_admin: true` | 201, champs ignorés |
| Corps trop gros | plus de 1 Mo, avec et sans `Content-Length` | 413, rien en base |
| Corps sous la limite | `customer` de 1 000 000 caractères | 422 (la limite laisse passer, la validation refuse) |
| Échec de la réaction | `audit` lève une erreur contenant un chemin secret | 500, `failed_node` = `audit`, le chemin n'apparaît pas |
| Moteur (unitaire) | clé inconnue, étape inconnue, chemin sans point | erreur explicite |

## Benchmark

Le script `benchmark/orders.k6.js` est identique dans les quatre PoC. Il envoie 90 % de commandes valides et 10 % de montants invalides, en trois paliers de 15 s (10, 50 puis 100 utilisateurs simultanés).

## Organisation de chaque PoC

```
poc/back/<stack>/
├── README.md                       choix techniques, écarts, résultats
├── scripts/poc.sh                  setup | test | serve | bench | all
├── benchmark/orders.k6.js          script k6 commun
└── benchmark/results/<stack>.json  résultat de référence
```
