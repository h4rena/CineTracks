# 🎬 CineTracks

Application mobile de suivi de films et séries : découvrir des films, rechercher un titre, consulter les détails et gérer une liste personnelle (à voir / vu, favoris, notes).

![Animation CineTracks : bandeau de cinéma et notation par étoiles](docs/cinetracks-demo.gif)

Le projet a été généré à neuf avec le template Ionic Vue `tabs`. Firebase est utilisé pour l'authentification et la synchronisation de la bibliothèque, avec un repli local lorsque la configuration n'est pas renseignée.

## 1. État actuel

| Dossier | Contenu |
|---|---|
| `app/` | Application Ionic Vue : MVP découverte + recherche + détails + liste locale |
| `api/` | API proxy TMDB autonome (Node/Express), lancée indépendamment de l'app |
| Firebase | Authentification et synchronisation Firestore de la bibliothèque |
| `README.md` | Documentation en cours |

MVP en place : films populaires et tendances, recherche (debounce 250 ms), page détail (infos, genres, films similaires), liste persistée localement avec favoris, statut et note sur 5 étoiles, comptes Firebase et synchronisation Firestore.

## 2. Stack technique

| Technologie | Utilisation |
|---|---|
| Vue 3 + TypeScript | Interface (`<script setup lang="ts">`) |
| Ionic Vue 9 | Composants mobiles et navigation par onglets |
| Vue Router 5 | Routage (`/tabs/...`, `/movie/:id`) |
| Capacitor 8 | Persistance locale (`@capacitor/preferences`) ; `Camera`, `App`, `Keyboard`, `Status Bar` installés |
| Android Studio + SDK Android | Compilation et test sur émulateur / appareil (à installer) |
| Vite 8 | Serveur de dev et build |
| Vitest / Playwright | Tests unitaires et e2e (template Ionic) |
| ESLint / Prettier / vue-tsc | Qualité et typage |
| Node.js + Express | API proxy TMDB autonome (`api/`) |
| TMDB API | Catalogue de films (appelée uniquement par l'API) |
| Firebase Authentication | Comptes utilisateurs (e-mail / mot de passe) |
| Cloud Firestore | Bibliothèque synchronisée par utilisateur |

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
│   │   │   ├── useAuth.ts           # session Firebase Auth
│   │   │   └── useBibliotheque.ts   # état partagé, cache + synchronisation
│   │   ├── services/
│   │   │   ├── firebase.ts          # initialisation Firebase
│   │   │   ├── bibliothequeFirestore.ts # lecture/écriture Firestore
│   │   │   ├── tmdb.ts              # client de l'API CineTracks + ErreurApi + urlImage
│   │   │   └── stockage.ts          # Preferences avec validation JSON
│   │   ├── types/
│   │   │   ├── bibliotheque.ts
│   │   │   └── movie.ts
│   │   ├── utils/{format,erreur}.ts
│   │   ├── views/
│   │   │   ├── TabsPage.vue
│   │   │   ├── DecouvertePage.vue
│   │   │   ├── RecherchePage.vue
│   │   │   ├── BibliothequePage.vue
│   │   │   ├── ConnexionPage.vue
│   │   │   ├── InscriptionPage.vue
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
├── api/
│   ├── src/
│   │   ├── server.js                # démarrage HTTP
│   │   ├── app.js                   # routes Express + gestion d'erreurs
│   │   └── tmdb.js                  # client TMDB + normalisation
│   ├── test/                        # tests unitaires et HTTP
│   ├── .env / .env.example
│   └── package.json
├── docs/
│   └── cinetracks-demo.gif          # animation affichée en haut du README
├── firebase.json                    # configuration Firebase CLI
├── firestore.rules                  # règles de sécurité Firestore
├── firestore.indexes.json
└── README.md
```

## 4. Démarrage

L'API et l'application se lancent séparément, dans deux terminaux.

```bash
# Terminal 1 — API
cd api
npm install
cp .env.example .env     # renseigner TMDB_API_KEY
npm run dev              # http://localhost:3000

# Terminal 2 — application
cd app
npm install
cp .env.example .env     # VITE_API_URL + configuration Firebase
npm run dev              # http://localhost:8100
```

Application sur `http://localhost:8100`. Android Studio n'est nécessaire que pour le build et les tests natifs (voir section 7).

Commandes utiles — API (`api/`) :

```bash
npm start          # démarrage sans watch
npm run dev        # redémarrage automatique
npm test           # tests Node (sans appel à TMDB)
```

Commandes utiles — application (`app/`) :

```bash
npm run lint       # ESLint + typecheck e2e + Prettier
npm run lint:fix   # correction automatique
npm run build      # vue-tsc + build de production dans dist/
npm run preview
npm run test:unit
npm run test:e2e   # nécessite les navigateurs Playwright
```

## 5. Configuration TMDB

La clé TMDB n'est plus exposée à l'application : elle est utilisée uniquement par l'API.

1. Créer un compte sur https://www.themoviedb.org et demander une clé API v3 dans les paramètres du compte.
2. Renseigner `api/.env` :

```dotenv
TMDB_API_KEY=ta_clé_ici
```

3. Relancer l'API (`npm run dev` dans `api/`).
4. Dans `app/.env`, pointer l'application vers l'API :

```dotenv
VITE_API_URL=http://localhost:3000
```

5. Relancer `npm run dev` dans `app/`.

Sans clé, l'API démarre quand même : `/api/health` indique `tmdbConfigured: false` et les routes films répondent `503` avec un message explicite, affiché par l'application.

Routes exposées par l'API : `/api/movies/popular`, `/api/movies/trending`, `/api/movies/search?q=...`, `/api/movies/:id`, `/api/movies/:id/similar`. Langue : `fr-FR`. Timeout TMDB : 10 s côté API, 12 s côté client. L'API normalise les données selon les types de `types/movie.ts` ; l'application ne manipule plus le format brut TMDB.

Détails de l'API (configuration, routes, tests) : [`api/README.md`](api/README.md).

## 6. Firebase (Authentication + Firestore)

Firebase gère les comptes utilisateurs et la synchronisation de la bibliothèque. L'intégration est en place dans `app/` :

- `services/firebase.ts` initialise `firebase/app`, `firebase/auth` et `firebase/firestore` à partir des variables `VITE_FIREBASE_*` ;
- `composables/useAuth.ts` expose la session (`utilisateur`, `uid`, `email`, connexion e-mail / mot de passe, connexion Google, inscription, déconnexion, réinitialisation du mot de passe) ;
- `views/ConnexionPage.vue` et `views/InscriptionPage.vue` fournissent les écrans d'authentification, avec un bouton **Continuer avec Google** ;
- `router/index.ts` protège `/tabs/bibliotheque` : un utilisateur non connecté est redirigé vers `/connexion` ;
- `services/bibliothequeFirestore.ts` et `composables/useBibliotheque.ts` synchronisent la liste, `Preferences` restant le cache hors ligne ;
- `firestore.rules` limite chaque utilisateur à ses propres données.

### Configuration dans la console Firebase

1. Créer un projet Firebase et y ajouter une application Web.
2. Activer **Authentication > Sign-in method > E-mail / mot de passe** et **Google**.
3. Pour Google, vérifier que le domaine utilisé (`localhost` en développement) figure dans **Authentication > Settings > Authorized domains**.
4. Créer une base **Cloud Firestore**.
5. Copier la configuration Web dans `app/.env` :

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

6. Redémarrer `npm run dev`.

La connexion Google utilise `signInWithPopup` et ouvre une fenêtre Google. Sur navigateur, autoriser les pop-ups pour le site. Sur un futur build Android/iOS, il faudra ajouter un plugin natif Google (par exemple `@capacitor-firebase/authentication`) : le flux popup n’est pas fiable dans une WebView.

Tant que ces variables sont absentes, l'application démarre en **mode local** : la bibliothèque reste dans `Preferences`, les écrans de connexion affichent un avertissement et la page « Ma liste » reste accessible sans compte.

### Règles de sécurité Firestore

Le fichier [`firestore.rules`](firestore.rules) autorise uniquement :

```text
users/{uid}/films/{movieId}
```

en lecture et écriture lorsque `request.auth.uid == uid`. Déploiement :

```bash
npm install -g firebase-tools   # une seule fois
firebase login
firebase use --add              # sélectionner le projet Firebase
firebase deploy --only firestore:rules
```

Structure des documents :

```text
users/
  {uid}/
    films/
      {movieId}/
        id
        titre
        affiche
        statut            # 'a_voir' | 'vu'
        note              # number | null
        favori            # boolean
        ajouteLe
        misAJourLe
```

### Fonctionnement de la synchronisation

- Cache local par utilisateur : `cinetracks.bibliotheque.<uid>` ; les ajouts sans compte utilisent `cinetracks.bibliotheque`.
- Au démarrage, le cache est chargé immédiatement, puis `onSnapshot` écoute la collection Firestore.
- Chaque ajout, changement de statut, note ou favori est écrit dans Firestore ; une suppression supprime le document.
- Au premier instantané, la version la plus récente (`misAJourLe`) est conservée par film ; les entrées absentes du cloud sont envoyées.
- Les films ajoutés sans compte sont migrés vers le compte à la connexion, puis le cache invité est vidé.
- En cas d'échec réseau, la liste reste utilisable localement et un message est affiché dans « Ma liste ».

La configuration Web Firebase est publique côté client : la sécurité repose sur les règles Firestore, pas sur le fait de cacher ces valeurs.

## 7. Android Studio (à configurer)

Android Studio est requis pour compiler l'application et la tester sur émulateur ou appareil physique. Il n'est pas encore installé sur la machine de développement.

- [ ] Installer Android Studio (https://developer.android.com/studio) et le SDK Android via le **SDK Manager**.
- [ ] Définir `ANDROID_HOME` (ou `ANDROID_SDK_ROOT`) vers le dossier du SDK.
- [ ] Ajouter la plateforme Capacitor au projet :

```bash
cd app
npx cap add android
```

- [ ] À chaque modification du code web, reconstruire puis synchroniser le projet natif :

```bash
npm run build
npx cap sync
```

- [ ] Ouvrir le projet natif dans Android Studio : `npx cap open android` (ou ouvrir le dossier `app/android`).
- [ ] Lancer l'application sur un émulateur ou un appareil physique depuis Android Studio, ou avec `npx cap run android`.
- [ ] Vérifier les permissions (Internet, caméra si utilisée) et le fonctionnement sur plusieurs tailles d'écran.

Le dossier `app/android/` est généré par Capacitor : il ne faut pas modifier à la main les fichiers source générés. Le build web reste la source de vérité.

## 8. Données locales

`useBibliotheque.ts` stocke une entrée par film dans `Preferences` :

- `cinetracks.bibliotheque.<uid>` pour un utilisateur connecté ;
- `cinetracks.bibliotheque` pour le mode invité (migré vers le compte à la connexion).

```text
{ id, titre, affiche, note: number|null, favori: boolean, statut: 'a_voir'|'vu', ajouteLe, misAJourLe? }
```

La lecture est validée (tableau d'entrées valides, sinon valeur par défaut) et une sauvegarde automatique est déclenchée par un `watch` profond. `main.ts` attend `initialiserAuth()` et `restaurerBibliotheque()` avant de monter l'application. Firestore active aussi `persistentLocalCache` (IndexedDB) en complément du cache `Preferences`.

## 9. Choix techniques

- L'app ne parle jamais directement à TMDB : `services/tmdb.ts` est un client HTTP de l'API `api/`, qui centralise la clé, les appels et la normalisation.
- L'API est sans état et se lance indépendamment de l'app ; en développement, l'app cible `VITE_API_URL` (CORS autorisé par `CORS_ORIGIN`).
- `ErreurApi` transporte le statut HTTP et un message lisible renvoyé par l'API, converti par `utils/erreur.ts`.
- Les composables partagent un état au niveau module (une seule liste pour toutes les pages).
- La recherche annule les réponses périmées via un identifiant de requête (évite les résultats parasites en cas de saisie rapide).
- Les pages utilisent les gestes Ionic : `ion-refresher`, `ion-segment`, `ion-searchbar`, `ion-back-button`.
- Pallier l'absence d'affiche TMDB par un bloc texte dans `MovieCard.vue`.
- Firebase est optionnel au démarrage : sans variables `VITE_FIREBASE_*`, l'app continue en mode local et le routeur ne bloque pas « Ma liste ».
- La synchronisation utilise un `onSnapshot` Firestore par utilisateur ; les écritures sont faites document par document pour rester réactives.
- Le premier instantané fusionne cloud et cache local (Firestore prioritaire), puis Firestore devient la source de vérité.
- La session Firebase est initialisée une seule fois (promesse partagée) entre `main.ts` et le garde du routeur.
- Google utilise `GoogleAuthProvider` + `signInWithPopup` (mode web actuel) ; le fournisseur doit être activé dans la console Firebase.

## 10. Suite du projet (hors MVP)

- [x] **Isoler l'API** : proxy TMDB autonome dans `api/`, clé côté serveur, lancement séparé.
- [x] **Intégrer Firebase** : Authentication, écrans connexion / inscription, protection de « Ma liste », règles Firestore et synchronisation de la bibliothèque (voir section 6).
- [ ] Statistiques (films vus, note moyenne) et filtres avancés.
- [ ] Stockage hors ligne SQLite et synchronisation.
- [ ] Build Android avec Android Studio (`npx cap add android`, `npx cap sync`) et test sur émulateur / appareil.
- [ ] Initialiser Git et committer le socle (en attente).

## 11. Ressources

- Firebase : https://firebase.google.com/docs/web/setup
- Firebase Auth : https://firebase.google.com/docs/auth
- Cloud Firestore : https://firebase.google.com/docs/firestore
- Ionic Vue : https://ionicframework.com/docs/vue/overview
- Vue 3 : https://vuejs.org/guide/introduction.html
- Capacitor : https://capacitorjs.com/docs
- Capacitor Android : https://capacitorjs.com/docs/android
- Android Studio : https://developer.android.com/studio
- TMDB : https://developer.themoviedb.org/docs
- Vite : https://vite.dev/guide/
