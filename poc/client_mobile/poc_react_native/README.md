# React Native Web + TypeScript

This AREA prototype displays 100 workflows, search, a result counter, enable/disable,
French/English, and a simulated network error.

Run `./setup_and_run.sh`. The script creates an Expo Web project when needed, copies
`App.tsx`, installs dependencies, and starts the browser application.

Manual test: search for `Workflow 50`, check that the counter shows 1, toggle its state,
click `FR / EN`, then click `Network` to display the error.
