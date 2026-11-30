# 🎬 CineTracks

Application mobile de suivi de films et séries : découvrir des films, rechercher un titre, consulter les détails et gérer une liste personnelle (à voir / vu, favoris, notes).

Le projet a été généré à neuf avec le template Ionic Vue `tabs`. L'ancien projet de TP (« Gargote ») est conservé dans `_archive/` comme référence.

## 1. État actuel

| Dossier | Contenu |
|---|---|
| `app/` | Application Ionic Vue : MVP découverte + recherche + détails + liste locale |
| `_archive/gargote-app/`, `_archive/gargote-api/` | Ancien TP conservé, non utilisé |
| `README.md` | Documentation en cours |

MVP en place : films populaires et tendances, recherche (debounce 250 ms), page détail (infos, genres, films similaires), liste locale persistée avec favoris, statut et note sur 5 étoiles.

## 2. Stack technique

| Technologie | Utilisation |
|---|---|
| Vue 3 + TypeScript | Interface (`<script setup lang="ts">`) |
| Ionic Vue 9 | Composants mobiles et navigation par onglets |
| Vue Router 5 | Routage (`/tabs/...`, `/movie/:id`) |
| Capacitor 8 | Persistance locale (`@capacitor/preferences`) ; `Camera`, `App`, `Keyboard`, `Status Bar` installés |
| Vite 8 | Serveur de dev et build |
| Vitest / Playwright | Tests unitaires et e2e (template Ionic) |
| ESLint / Prettier / vue-tsc | Qualité et typage |
| TMDB API | Catalogue de films (appel direct depuis l'app pour le MVP) |

Node.js >= 22.12 requis. Capacitor est volontairement épinglé en **8.5.3** : la version 9 générée par le CLI exige Node >= 24.

## 3. Structure

```text
CineTracks/
├── app/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MovieCard.vue        # affiche, titre, note, favori
│   │   │   ├── MovieList.vue        # chargement / erreur / vide / grille
│   │   │   └── RatingStars.vue      # note sur 5 étoiles
│   │   ├── composables/
│   │   │   └── useBibliotheque.ts   # état partagé + persistance
│   │   ├── services/
│   │   │   ├── tmdb.ts              # appels API + ErreurApi + urlImage
│   │   │   └── stockage.ts          # Preferences avec validation JSON
│   │   ├── types/movie.ts
│   │   ├── utils/{format,erreur}.ts
│   │   ├── views/
│   │   │   ├── TabsPage.vue
│   │   │   ├── DecouvertePage.vue
│   │   │   ├── RecherchePage.vue
│   │   │   ├── BibliothequePage.vue
│   │   │   └── MovieDetailPage.vue
│   │   ├── router/index.ts
│   │   ├── theme/variables.css
│   │   ├── main.ts
│   │   └── App.vue
│   ├── tests/{unit,e2e}/
│   ├── capacitor.config.ts
│   ├── .env / .env.example
│   ├── ionic.config.json
│   ├── vite.config.ts
│   └── package.json
├── _archive/                         # ancien projet Gargote
└── README.md
```

## 4. Démarrage

```bash
cd app
npm install
cp .env.example .env
npm run dev
```

Application sur `http://localhost:8100`.

Commandes utiles :

```bash
npm run lint       # ESLint + typecheck e2e + Prettier
npm run lint:fix   # correction automatique
npm run build      # vue-tsc + build de production dans dist/
npm run preview
npm run test:unit
npm run test:e2e   # nécessite les navigateurs Playwright
```

## 5. Configuration TMDB

1. Créer un compte sur https://www.themoviedb.org et demander une clé API v3 dans les paramètres du compte.
2. Renseigner `app/.env` :

```dotenv
VITE_TMDB_API_KEY=ta_clé_ici
```

3. Relancer `npm run dev` (Vite ne recharge pas les variables d'environnement à chaud).

Sans clé, chaque écran affine un message « Clé TMDB manquante » au lieu des films. La clé est exposée dans le navigateur avec le préfixe `VITE_` : acceptable pour le développement ; prévoir un proxy serveur avant une mise en production.

Endpoints utilisés dans `services/tmdb.ts` : `/movie/popular`, `/trending/movie/week`, `/search/movie`, `/movie/:id`, `/movie/:id/similar`. Langue : `fr-FR`. Timeout : 10 s. Les réponses sont normalisées dans `types/movie.ts`.

## 6. Données locales

`useBibliotheque.ts` stocke une entrée par film dans `Preferences` sous la clé `cinetracks.bibliotheque` :

```text
{ id, titre, affiche, note: number|null, favori: boolean, statut: 'a_voir'|'vu', ajouteLe }
```

La lecture est validée (tableau d'entrées valides, sinon valeur par défaut) et une sauvegarde automatique est déclenchée par un `watch` profond. `main.ts` attend la restauration avant de monter l'application.

## 7. Choix techniques

- Toutes les requêtes passent par `services/tmdb.ts` ; les pages n'appellent jamais `fetch` directement.
- `ErreurApi` transporte le statut HTTP et un message lisible, converti par `utils/erreur.ts`.
- Les composables partagent un état au niveau module (une seule liste pour toutes les pages).
- La recherche annule les réponses périmées via un identifiant de requête (évite les résultats parasites en cas de saisie rapide).
- Les pages utilisent les gestes Ionic : `ion-refresher`, `ion-segment`, `ion-searchbar`, `ion-back-button`.
- Pallier l'absence d'affiche TMDB par un bloc texte dans `MovieCard.vue`.

## 8. Suite du projet (hors MVP)

- [ ] Décider du passage derrière un proxy API (clé TMDB côté serveur).
- [ ] Authentification Firebase et synchronisation Firestore de la bibliothèque.
- [ ] Statistiques (films vus, note moyenne) et filtres avancés.
- [ ] Stockage hors ligne SQLite et synchronisation.
- [ ] Build Android (`npx cap add android`) et test sur appareil.
- [ ] Initialiser Git et committer le socle (en attente).

## 9. Ressources

- Ionic Vue : https://ionicframework.com/docs/vue/overview
- Vue 3 : https://vuejs.org/guide/introduction.html
- Capacitor : https://capacitorjs.com/docs
- TMDB : https://developer.themoviedb.org/docs
- Vite : https://vite.dev/guide/
