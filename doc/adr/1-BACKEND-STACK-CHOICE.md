# ADR 1 : Choix de la stack du backend

- Statut : accepté (remplace le choix initial de Gin)
- Date : 7 décembre 2026

## Contexte
Nous avions d'abord opté pour Gin. Après une réflexion plus approfondie, nous avons réévalué les options pour trouver une stack plus adaptée au projet et à l'équipe.

## Options étudiées
Django, Gin, NestJS, .NET. \
Comparaison détaillée dans [BENCHMARK-BACK.md](../benchmarks/back/BENCHMARK-BACK.md).

## Décision
Nous avons retenu Django.

### Raisons
- Fonctionnalités intégrées (ORM, auth, migrations).
- Écosystème adapté à Area (OAuth2, tâches planifiées).
- Langage documenté et maîtrisé par l'équipe.

### Conséquences
- Positives : développement plus rapide au démarrage, architecture cohérente.
- Négatives : performances brutes inférieures à Gin, impact négligable pour Area.