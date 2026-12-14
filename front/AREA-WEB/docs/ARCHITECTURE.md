# Documentation technique — AREA Web

## 1. Présentation

AREA Web est le client navigateur du projet AREA. Il permet de se connecter,
créer et modifier des automatisations, configurer leurs nodes, les enregistrer
et lancer une exécution manuelle.

Le front ne stocke pas les AREA comme source de vérité : il les charge et les
enregistre via l’API Django REST Framework.

Technologies principales :

- React et TypeScript ;
- Vite pour le développement et le build ;
- `localStorage` pour conserver le token de session ;
- API REST Django REST Framework ;
- GitHub Pages pour l’hébergement statique.

## 2. Organisation du code

```text
AREA-WEB/
├── index.html
├── vite.config.ts                 # Configuration Vite, proxy local et base Pages
├── package.json                  # Scripts de développement, lint et build
├── src/
│   ├── main.tsx                  # Montage React et styles globaux
│   ├── App.tsx                   # Session et choix authentification / éditeur
│   ├── api.ts                    # Types API et appels HTTP
│   ├── workflow-model.ts         # Conversion, validation et sérialisation du graphe
│   ├── index.css                 # Variables de thème et styles globaux
│   └── components/
│       ├── AuthPage.tsx          # Connexion et inscription
│       ├── AreaBuilder.tsx       # Orchestration de l’éditeur
│       ├── AreaToolbar.tsx       # Métadonnées, sauvegarde et exécution d’une AREA
│       ├── AddNodeMenu.tsx       # Menu d’ajout de nodes
│       ├── NodeConfigPanel.tsx   # Configuration de la node sélectionnée
│       ├── node.tsx              # Affichage, déplacement et connexions d’une node
│       ├── Button.tsx            # Bouton partagé
│       ├── node-catalog.ts       # Types de nodes et champs de configuration
│       ├── node-layout.ts        # Dimensions et sorties visuelles des nodes
│       └── *.css                 # Styles propres aux composants
└── docs/
    └── ARCHITECTURE.md           # Présente documentation
```

## 3. Responsabilités des modules

### `main.tsx` et `App.tsx`

`main.tsx` monte l’application React dans l’élément `root` et charge les styles
globaux.

`App.tsx` conserve le token sous la clé `area.web.token` dans `localStorage`.
Sans token, il affiche `AuthPage`. Après authentification, il affiche
`AreaBuilder`. La déconnexion supprime le token et revient à la connexion.

### `AuthPage.tsx`

Ce composant gère les formulaires de connexion et d’inscription. Après une
inscription, il tente de connecter l’utilisateur. Le token obtenu est transmis
à `App.tsx`.

### `api.ts`

Ce module centralise les types et requêtes HTTP :

- authentification et inscription ;
- lecture, création, modification et suppression des AREA ;
- création, modification et suppression des nodes ;
- exécution manuelle d’une AREA.

Les appels authentifiés ajoutent `Authorization: Token <token>`. L’URL de base
vient de `VITE_API_URL`; si elle est absente, le client utilise des chemins
relatifs.

### `AreaBuilder.tsx`

`AreaBuilder` orchestre l’éditeur et conserve ses états :

- AREA chargées et AREA en cours d’édition ;
- nom, description et état actif ;
- nodes, connexions et node sélectionnée ;
- état d’enregistrement, messages et erreurs ;
- données JSON d’entrée pour une exécution manuelle.

Il charge les AREA au démarrage, demande confirmation avant d’abandonner des
modifications non enregistrées et déconnecte l’utilisateur si l’API renvoie
une erreur 401.

### Composants de l’éditeur

- `AreaToolbar.tsx` gère la sélection ou création d’une AREA, ses métadonnées,
  l’enregistrement, la suppression, la déconnexion et l’exécution.
- `AddNodeMenu.tsx` liste les définitions de `node-catalog.ts`.
- `node.tsx` affiche une node, permet de la déplacer et gère ses ports de
  connexion.
- `NodeConfigPanel.tsx` affiche les champs de la node sélectionnée. Si sa
  définition est inconnue, il permet d’éditer sa configuration en JSON.
- `Button.tsx` fournit les variantes de bouton partagées.

Chaque composant importe sa propre feuille CSS. `index.css` ne contient que
les règles globales et les variables de couleur.

### `node-catalog.ts` et `node-layout.ts`

`node-catalog.ts` contient les définitions actuellement connues du front :

- `manual` : déclencheur manuel ;
- `condition.compare` : comparaison d’un champ d’entrée ;
- `email.send` : réaction d’envoi d’e-mail.

Les définitions décrivent le type, le nom, la description et les champs
utilisés par le panneau de configuration. `validateNodeConfig` vérifie les
champs avant l’enregistrement. Le catalogue est actuellement statique : un
nouveau type doit être ajouté au front et pris en charge par le backend.

`node-layout.ts` définit les dimensions utilisées par l’affichage et le nombre
de sorties visuelles de chaque type de node.

### `workflow-model.ts`

Ce module contient les transformations du graphe, séparées de l’interface :

- conversion des types API en types visuels et inversement ;
- reconstruction des nodes et connexions à partir d’une AREA chargée ;
- calcul d’un ordre valide pour l’enregistrement ;
- détection des références invalides, sorties en double et boucles ;
- sérialisation d’une node avec son parent et sa branche `true` ou `false` ;
- identification des nodes API supprimées dans l’éditeur.

## 4. Authentification et API

Le backend utilise des tokens DRF :

```text
POST /auth/login/
    │ token
    ▼
localStorage (area.web.token)
    │
    ▼
Authorization: Token <token>
    │
    ├── GET /areas/
    ├── POST /areas/
    ├── PATCH /areas/<id>/
    └── /areas/<id>/nodes/ et /run/
```

En développement, Vite proxyfie `/auth` et `/areas` vers
`http://localhost:8081`. En production, `VITE_API_URL` doit être l’URL publique
HTTPS du backend. Le backend doit aussi autoriser l’origine du site dans sa
configuration CORS ; le proxy Vite ne s’applique pas au site publié.

## 5. Cycle d’édition et d’enregistrement

1. `AreaBuilder` charge une AREA avec `GET /areas/<id>/`.
2. `buildWorkflow` reconstruit les nodes et leurs connexions.
3. L’utilisateur ajoute, déplace, configure ou relie les nodes. Une condition
   possède deux sorties : vraie et fausse.
4. Avant la sauvegarde, le graphe et les configurations sont validés.
5. L’AREA est créée ou mise à jour.
6. Les nodes sont sérialisées dans l’ordre parent-enfant. Les nouvelles nodes
   sont créées, les existantes mises à jour, puis les nodes retirées sont
   supprimées côté API.
7. Le front recharge l’AREA enregistrée et remet son état local à jour.

Le JSON « Données de test » de la barre latérale est l’entrée transmise à
`POST /areas/<id>/run/`. Ce n’est pas la configuration du mail ou des nodes.
L’exécution peut déclencher une vraie réaction configurée, par exemple envoyer
un e-mail.

## 6. Styles et thème

Les variables globales du thème sont définies dans `src/index.css` :

- Midnight Violet : `#1b1235` ;
- Lilac Haze : `#dcccf4` ;
- Neon Yellow : `#e8ff3b`.

Le canvas conserve un fond clair quadrillé. Les styles de l’authentification,
de la barre latérale, des nodes et des contrôles sont dans les fichiers CSS
associés aux composants.

## 7. Développement et validation

Depuis `front/AREA-WEB` :

```bash
npm ci
npm run dev
```

Vérifications disponibles :

```bash
npm run lint
npm run build
npm run preview
```

`npm run build` lance `tsc -b`, puis produit le site compilé dans `dist/`.
Le projet n’a actuellement pas de commande ni de framework de tests unitaires
front. La CI exécute le lint et le build.

## 8. Déploiement

Le workflow de déploiement attend la fin du workflow `CI`. Il publie uniquement
si la CI a réussi pour un push vers `main`. Il récupère le commit testé,
reconstruit le front puis déploie `dist/` sur GitHub Pages.

La variable de dépôt GitHub Actions `VITE_API_URL` doit contenir l’URL publique
HTTPS du backend. La configuration Vite utilise le nom du dépôt comme chemin de
base lors d’un build GitHub Actions, par exemple `/Area/`.

## 9. Limites actuelles

- Le catalogue des nodes est statique et ne découvre pas les capacités du
  backend automatiquement.
- Le front ne dispose pas encore de tests unitaires.
- L’URL de l’API intégrée au build est publique ; elle ne doit pas contenir de
  secret.
- GitHub Pages ne sert que le front statique. Le backend doit être hébergé
  séparément, accessible en HTTPS et configuré pour accepter l’origine du site.
