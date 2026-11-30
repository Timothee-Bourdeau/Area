# POC web de comparaison

Chaque version affiche une liste locale de dix tâches avec les mêmes actions :
ajouter une tâche, la cocher et filtrer « Toutes », « À faire » ou « Terminées ».
Les modifications ne sont pas enregistrées.

## Lancer les projets

Depuis la racine du dépôt :

| Stack | Commandes | URL |
|---|---|---|
| React + TypeScript + Vite | `cd poc/client_web/poc_react && npm install && npm run dev` | http://localhost:4173 |
| Rust + Leptos | `cd poc/client_web/poc_rust && trunk serve` | http://localhost:4175 |
| SvelteKit | `cd poc/client_web/poc_sveltekit && npm install && npm run dev` | http://localhost:4174 |

Prérequis Rust : `rustup target add wasm32-unknown-unknown` et `cargo install trunk`.
