# Flutter Web + Dart

This AREA prototype displays 100 workflows, search, a result counter, enable/disable,
French/English, and a simulated network error.

Run `./setup_and_run.sh`. The script uses Flutter if installed, otherwise downloads a local
stable SDK, installs dependencies, and starts the browser application.

Manual test: search for `Workflow 50`, check that the counter shows 1, toggle its state,
click `FR / EN`, then click `Network` to display the error.
