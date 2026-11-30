# Kotlin/JS

This AREA prototype runs in the browser and offers the same scenario as React Native Web
and Flutter Web: 100 workflows, search, enable/disable, French/English, and a simulated
error.

Run `./setup_and_run.sh`. If Java 17 or Gradle is missing on Ubuntu, the script installs
them with `sudo apt-get`, then starts the Kotlin web server.

Manual test: search for `Workflow 50`, check that the counter shows 1, toggle its state,
click `FR / EN`, then click `Network` to display the error.
