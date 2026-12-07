# Benchmark backend

PoC identique pour chaque framework : `GET /ping` → `{"status": "ok"}`.

| | Django | Gin | NestJS | .NET |
|---|---|---|---|---|
| Langage | Python | Go | TypeScript | C# |
| Temps de réalisation du PoC (min) | 10 | 30 | 5 | 30 |
| Performance (/5) | 3 | 5 | 4 | 5 |
| Sécurité (/5) | 5 | 3 | 4 | 5 |
| Prise en main (/5) | 5 | 3 | 5 | 3 |
| Lisibilité (/5) | 5 | 3 | 5 | 3 |
| Doc en ligne (/5) | 5 | 3 | 4 | 5 |
| Fonctionnalités intégrées | 5 | 2 | 4 | 4 |

NestJS est écarté : même langage que le front (TypeScript).

## Conclusion

Stack retenue: Django

Raisons:
- Ecosystème adapté à Area:
    - OAuth: django-allauth,
    - Tâches planifiées: Celery,
    - Documentation OpenAPI: drf-spectacular
- Fonctionnalités intégrées utiles:
    - ORM,
    - Migrations,
    - Authentification
- Langage et stack plus documentés.
- Langage lisible et maîtrisé avec une architecture complète et maintenable.

Limites:
- Moins performant, mais puisque Area possède beaucoup de traitement en arrière plan, l'impact est moins grand.