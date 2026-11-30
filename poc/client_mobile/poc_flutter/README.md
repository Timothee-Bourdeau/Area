# Flutter Web + Dart

Ce prototype AREA affiche 100 workflows, une recherche, un compteur de résultats,
l'activation/désactivation, le français/anglais et une erreur réseau simulée.

Lancer `./setup_and_run.sh`. Le script utilise Flutter s'il est installé ; sinon il
télécharge un SDK stable local, installe les dépendances et démarre l'application web.

Test manuel : rechercher `Workflow 50`, vérifier que le compteur affiche 1, changer son
état, cliquer sur `FR / EN`, puis sur `Network` pour afficher l'erreur.
