# Comparatif des stacks web

## Périmètre

Nous avons réalisé trois versions d'une même petite liste de tâches : dix
éléments initiaux, ajout d'une tâche, case à cocher et filtres « Toutes »,
« À faire » et « Terminées ». Les données restent en mémoire et sont perdues au
rechargement. Les styles sont communs pour que le design ne favorise pas une
stack.

Ce POC permet de comparer une interface et quelques opérations simples. Il ne
comprend ni appel API, ni persistance, ni formulaire complexe, ni grande liste.
Les résultats ne préjugent donc pas du comportement d'une application complète
ou d'un projet d'équipe.

## 1. Performance

### Mesures disponibles

| Stack | Bundle client brut | Bundle client gzip | Build de production | Démarrage relevé |
|---|---:|---:|---:|---:|
| React + TypeScript + Vite | 228,4 kB | 71,6 kB | 1,33 s | 81 ms |
| Rust + Leptos (CSR/WebAssembly) | 197,0 kB | 67,6 kB | 0,68 s | 72 ms |
| SvelteKit | 105,0 kB | 41,4 kB | 1,82 s | 69 ms |

Les bundles incluent les fichiers client JavaScript/CSS, et le WebAssembly pour
Leptos. Le HTML est exclu. Les tailles gzip sont calculées séparément pour
chaque fichier avec gzip ; elles donnent un ordre de grandeur, pas une mesure
du transfert HTTP réel. Les builds ont été exécutés trois fois de suite sur la
même machine, avec les artefacts et caches déjà présents ; la valeur présentée
est la médiane. Les commandes et étapes de build ne sont pas identiques entre
les stacks : ces temps sont indicatifs et ne constituent pas une comparaison
contrôlée du temps de compilation à froid.
Environnement relevé : Linux, Node.js 24.12.0, Cargo 1.93.0 et Trunk 0.21.14.

Le démarrage est la médiane de cinq navigations de production avec cache
navigateur chaud, jusqu'à l'affichage des cases à cocher. Il s'agit d'une
mesure exploratoire précédente ; le navigateur et les détails complets du
protocole n'ont pas été consignés. Elle ne suit donc pas entièrement le protocole
recommandé ci-dessous et ne permet pas de conclure à un gagnant.


## 2. Expérience de développement

| Indicateur | React + TypeScript + Vite | Rust + Leptos | SvelteKit |
|---|---|---|---|
| Fichier principal de l'interface | 135 lignes | 214 lignes | 131 lignes |
| Éléments distinctifs | TypeScript et écosystème React ; Vite pour le développement et le build | Rust compilé en WebAssembly ; nécessite la cible wasm et Trunk | Framework avec routage et options de rendu intégrés |

Le nombre de lignes couvre uniquement le fichier principal de chaque
interface. Il ne compte ni CSS, ni configuration, ni code généré et ne mesure
pas directement la quantité de travail ou la difficulté. Les trois POC
reprennent les mêmes styles.

De manière générale, React bénéficie d'un grand écosystème et laisse le choix
des outils complémentaires, au prix de décisions supplémentaires. SvelteKit
fournit davantage de conventions intégrées et ses composants sont souvent
concis. Rust/Leptos offre le typage et les garanties de compilation de Rust,
mais ajoute l'apprentissage de Rust, WebAssembly et de son outillage. Les
différences d'expérience de développement ne sont pas mesurées dans ce POC.

## 3. Écosystème et pérennité

| Stack | Points forts généraux | Points de vigilance |
|---|---|---|
| **React + TypeScript + Vite** | Écosystème, documentation communautaire et choix de bibliothèques très vastes ; forte présence dans les ressources et offres d'emploi. | React fournit l'interface, pas toutes les conventions d'une application ; routage, données et état peuvent demander des outils distincts. |
| **Rust + Leptos** | Permet de rester dans l'écosystème Rust ; typage strict et vérifications à la compilation. | Écosystème front-end et ressources plus spécialisés ; moins de tutoriels et de solutions prêtes à l'emploi que pour React ; courbe d'apprentissage et chaîne WebAssembly plus exigeantes. |
| **SvelteKit** | Framework cohérent avec routage et stratégies de rendu ; composants souvent concis. | Écosystème plus petit que celui de React ; conventions propres à SvelteKit à apprendre et à suivre. |

Nous n'avons pas quantifié les bibliothèques disponibles, la fréquence des
mises à jour, les offres d'emploi ou la qualité de la documentation. Ces
éléments sont donc des observations générales, pas des résultats du benchmark.

## 4. Aspects projet

| Aspect | React + TypeScript + Vite | Rust + Leptos | SvelteKit |
|---|---|---|---|
| Rendu de cette version | SPA côté client ; React seul n'apporte pas de routage ou SSR intégré | CSR compilé en WebAssembly | Site statique pré-rendu avec `adapter-static` |
| SEO et rendu initial | Un framework ou une configuration supplémentaire est généralement nécessaire pour SSR/SSG | Cette version CSR ne fournit pas de contenu rendu côté serveur | Le pré-rendu statique fournit du HTML initial ; SSR est également pris en charge par le framework selon l'adaptateur |
| Déploiement de cette version | Fichiers statiques | Fichiers statiques, JavaScript et WebAssembly | Fichiers statiques |
| Accessibilité | Contrôles natifs et libellés observés ; aucun audit WCAG | Contrôles natifs et libellés observés ; aucun audit WCAG | Contrôles natifs et libellés observés ; aucun audit WCAG |
| Tests | Interactions vérifiées manuellement ; tests automatisés non ajoutés | Interactions vérifiées manuellement ; tests automatisés non ajoutés | Interactions vérifiées manuellement ; tests automatisés non ajoutés |

Les options SSR/SSG et de déploiement dépendent de la configuration retenue :
le tableau décrit les variantes présentes dans ce POC, pas toutes les
possibilités des écosystèmes. Nous n'avons pas comparé la taille d'images
Docker, le coût d'hébergement ou la testabilité avec une suite de tests
commune.

## Décision proposée

Nous proposons **React + TypeScript + Vite** pour la suite du projet. La
ce choix s'appuie sur les critères suivants :

- la réutilisation des compétences et du code entre web et mobile ;
- l'écosystème et la documentation disponibles ;
- la rapidité de mise en place du parcours principal ;
- un compromis acceptable entre performance, productivité et maintenance.

La réutilisation effective du code mobile dépendra toutefois du choix d'une
solution mobile compatible avec React ; Vite seul ne la garantit pas. Cette
décision ne découle pas d'un résultat de performance décisif : les mesures de
ce petit POC ne permettent pas de classer globalement les stacks. SvelteKit
reste pertinent pour un cadre plus intégré ; Rust/Leptos est à considérer si
l'utilisation de Rust devient un objectif architectural important.

## Lancer les versions

Les commandes détaillées, les prérequis et les ports sont indiqués dans le
[README du POC](./README.md).
