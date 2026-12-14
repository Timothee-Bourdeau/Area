# Documentation technique — AREA Mobile

## 1. Présentation

AREA Mobile est le client mobile du projet AREA. Il permet à un utilisateur
authentifié de consulter ses automatisations, d’ouvrir le détail d’une AREA et
d’activer ou de désactiver son exécution.

Le mobile ne construit pas les automatisations. La création et la configuration
complète des AREA restent réalisées depuis le client web. Le mobile consomme
l’API backend et agit sur les AREA appartenant à l’utilisateur connecté.

Technologies principales :

- React Native et Expo ;
- TypeScript ;
- AsyncStorage pour la session locale ;
- API REST Django REST Framework ;
- Expo EAS pour la génération de l’APK Android.

## 2. Organisation du code

```text
AREA-MOBILE/
├── App.tsx                         # Point d’entrée et session globale
├── index.ts                        # Entrée Expo
├── src/
│   ├── api.ts                      # Appels HTTP et types de réponse API
│   ├── areaMapper.ts               # Conversion ApiArea vers Workflow mobile
│   ├── config.ts                   # Configuration publique de l’API
│   ├── storage.ts                  # Session, token et langue locale
│   ├── theme.ts                    # Palette et couleurs communes
│   ├── types.ts                    # Types utilisés par l’interface
│   ├── components/
│   │   └── AuthFlow.tsx            # Parcours connexion / inscription
│   ├── hooks/
│   │   └── useWorkflows.ts         # Chargement et modification des AREA
│   ├── navigation/
│   │   └── AppNavigator.tsx        # Navigation des écrans authentifiés
│   └── screens/
│       ├── LoginScreen.tsx
│       ├── RegisterScreen.tsx
│       ├── SettingsScreen.tsx
│       ├── WorkflowListScreen.tsx
│       └── WorkflowDetailScreen.tsx
└── docs/
    └── ARCHITECTURE.md             # Présente documentation
```

## 3. Responsabilités des modules

### `App.tsx`

`App.tsx` est le point de composition de l’application. Il possède uniquement
les informations globales :

- l’état connecté ou déconnecté de l’utilisateur ;
- la langue sélectionnée ;
- les actions de connexion, déconnexion et expiration de session ;
- l’affichage du parcours d’authentification ou de l’application principale.

La logique métier des AREA n’est pas placée dans ce fichier.

### `AuthFlow`

`AuthFlow` orchestre les deux écrans publics :

```text
LoginScreen ⇄ RegisterScreen
```

Une inscription réussie renvoie vers la connexion. La connexion réussie
enregistre le token puis ouvre l’application authentifiée.

### `AppNavigator`

Le navigateur gère les écrans accessibles après connexion :

```text
WorkflowListScreen → WorkflowDetailScreen
        ↓
SettingsScreen
```

Il conserve l’AREA sélectionnée et transmet aux écrans les actions de navigation
et de modification.

### `useWorkflows`

Ce hook contient le cycle de vie des AREA :

1. récupérer le token local ;
2. appeler `GET /areas/` ;
3. convertir les réponses avec `areaToWorkflow` ;
4. exposer l’état de chargement et les erreurs ;
5. appeler `PATCH /areas/<id>/` lors d’un changement d’état ;
6. mettre à jour la liste après la réponse du serveur.

Si le token est invalide ou absent, la session locale est supprimée et
l’utilisateur est renvoyé vers la connexion.

### `api.ts`

Ce fichier centralise les appels réseau. Le helper HTTP :

- ajoute l’URL de base configurée ;
- ajoute `Content-Type: application/json` ;
- ajoute le header `Authorization` pour les routes protégées ;
- applique un timeout de dix secondes ;
- transforme les erreurs HTTP en erreurs lisibles par l’interface.

## 4. Flux d’authentification

Le backend utilise l’authentification par token DRF.

```text
Utilisateur
    │ email + mot de passe
    ▼
POST /auth/login/
    │ token
    ▼
AsyncStorage
    │ token normalisé
    ▼
Authorization: Token <token>
```

Le stockage nettoie les anciennes valeurs qui contiendraient déjà le préfixe
`Token`. Ainsi, une valeur `Token abc123` devient `abc123` avant d’être envoyée
au backend.

La session locale contient :

- `area.mobile.session` : email de l’utilisateur ;
- `area.mobile.token` : token d’authentification ;
- `area.mobile.language` : langue sélectionnée.

## 5. Flux de consultation et modification d’une AREA

Après la connexion, le mobile appelle :

```http
GET /areas/
Authorization: Token <token>
```

Le backend renvoie uniquement les AREA de l’utilisateur authentifié. Une AREA
contient notamment :

```json
{
  "id": 1,
  "name": "Workflow test mobile",
  "description": "...",
  "enabled": true,
  "nodes": []
}
```

Le champ `enabled` est affiché par le composant `Switch`. Lorsqu’il change :

```http
PATCH /areas/1/
Content-Type: application/json
Authorization: Token <token>

{"enabled": false}
```

L’interface est mise à jour à partir de la réponse du serveur, et non à partir
d’une valeur uniquement locale. L’état affiché reste donc cohérent avec la
base de données.

## 6. Configuration de l’API

La configuration se trouve dans `.env` et ne contient pas de secret :

```env
EXPO_PUBLIC_API_URL=https://area-33or.onrender.com
```

Pour un backend local :

```env
# Navigateur ou simulateur iOS
EXPO_PUBLIC_API_URL=http://localhost:8081

# Émulateur Android
EXPO_PUBLIC_API_URL=http://10.0.2.2:8081
```

Après une modification de `.env`, redémarrer Expo afin de recharger la
configuration publique.

## 7. Développement et validation

Depuis `front/AREA-MOBILE` :

```bash
npm install
cp .env.example .env
npm start
```

Vérifications utilisées par le projet :

```bash
npx tsc --noEmit
npx expo export --platform web
```

La CI vérifie également que le front mobile peut être installé, typé et exporté
pour le web.

## 8. Génération de l’APK

```bash
npx eas login
npm run apk
```

La commande utilise le profil `preview` défini dans `eas.json` et produit une
APK Android installable. Une nouvelle version doit être reconstruite après une
modification du code ou de la configuration embarquée.

## 9. Limites actuelles

- L’historique des exécutions n’est pas encore fourni par l’API mobile ;
  l’interface affiche donc un état vide pour cette partie.
- Le mobile ne propose pas encore la création ou la modification complète des
  nodes d’une AREA.
- L’URL de l’API est publique et définie au moment du build Expo ; elle ne doit
  pas être utilisée pour stocker des identifiants ou des secrets.
