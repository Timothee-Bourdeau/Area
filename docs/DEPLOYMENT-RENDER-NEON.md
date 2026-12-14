# Déploiement Render + Neon

## Architecture

- Neon fournit PostgreSQL.
- Render héberge l'API Django (`area-api`).
- Render Key Value fournit Redis pour Celery et le cache.
- `render.yaml` décrit l'API, le worker et Redis.
- GitHub Actions déclenche Render après une CI réussie sur `main`.

## Configuration Neon

Dans Neon, récupérer deux URLs :

- la connexion pooled pour `DATABASE_URL` ;
- la connexion directe, sans `-pooler`, pour `DATABASE_URL_UNPOOLED` et les migrations.

Ne jamais committer ces URLs : elles contiennent un mot de passe.

La configuration Django actuelle utilise encore les variables séparées
`DATABASE_HOST`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD` et
`DATABASE_PORT`. Les renseigner dans Render avec les composants de l'URL Neon
jusqu'à l'adaptation de `settings.py`.

## Configuration Render

1. Connecter le dépôt GitHub dans Render.
2. Créer une instance Blueprint à partir de `render.yaml`.
3. Renseigner les variables marquées `sync: false`, notamment les paramètres Neon.
4. Créer un Deploy Hook Render pour le service `area-api`.
5. Ajouter ce hook dans GitHub sous `Settings → Secrets and variables → Actions` avec le nom `RENDER_DEPLOY_HOOK_URL`.

Le workflow `CD - Render` déclenche le hook uniquement après une CI réussie sur
`main`. Le workflow peut aussi être lancé manuellement depuis GitHub Actions.
