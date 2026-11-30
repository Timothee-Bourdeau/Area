# Kotlin/JS

Ce prototype AREA s'exécute dans le navigateur et propose le même scénario que React Native
Web et Flutter Web : 100 workflows, recherche, activation/désactivation, français/anglais
et erreur simulée.

Lancer `./setup_and_run.sh`. Si Java 17 ou Gradle manque sur Ubuntu, le script les installe
avec `sudo apt-get`, puis démarre le serveur web Kotlin.

Test manuel : rechercher `Workflow 50`, vérifier que le compteur affiche 1, changer son
état, cliquer sur `FR / EN`, puis sur `Network` pour afficher l'erreur.
