# 🎬 CineTracks

Application mobile de suivi de films et séries : découvrir des titres, rechercher,
consulter les fiches détaillées, gérer une liste personnelle (à voir / vu, favoris,
notes), suivre les sorties à venir, personnaliser son profil et échanger avec la
communauté.

![Animation CineTracks : bandeau de cinéma et notation par étoiles](docs/cinetracks-demo.gif)

Le projet est une application **Ionic Vue + Capacitor** accompagnée d'une **API
Node/Express** qui sert de proxy TMDB. Firebase gère l'authentification, la
synchronisation de la bibliothèque, les profils, les commentaires et le fil social.
Un **mode local** reste disponible lorsque Firebase n'est pas configuré.

---

## Sommaire

1. [Fonctionnalités](#1-fonctionnalités)
2. [Stack technique](#2-stack-technique)
3. [Structure du projet](#3-structure-du-projet)
4. [Prérequis](#4-prérequis)
5. [Démarrage rapide](#5-démarrage-rapide)
6. [Configuration](#6-configuration)
7. [Routes](#7-routes)
8. [Android (build & installation)](#8-android-build--installation)
9. [Tests et qualité](#9-tests-et-qualité)
10. [Données locales et synchronisation](#10-données-locales-et-synchronisation)
11. [Documentation](#11-documentation)
12. [Git et branches](#12-git-et-branches)
13. [Sécurité](#13-sécurité)
14. [Points restants](#14-points-restants)

---

## 1. Fonctionnalités

### Découverte
- Films **populaires** et **tendances** (segments).
- Rafraîchissement par geste (`ion-refresher`).
- Cartes avec affiche, titre, note et accès à la fiche.

### Recherche
- Recherche **films + séries** en une seule requête (`/api/search`).
- Debounce de 250 ms et annulation des réponses périmées.
- États chargement / erreur / vide gérés par `MovieList.vue`.

### Ma liste
- Filtres **Tout / À voir / Vus / Favoris**.
- Note sur **5 étoiles**, statut `a_voir` / `vu`, favori.
- Cache local immédiat + synchronisation Firestore si connecté.
- Bascule automatique en **mode local** sans Firebase.

### À venir
- Films et séries non encore sortis (routes TMDB dédiées).
- Filtres **Tout / Films / Séries / Suivis**.
- Suivi d'une sortie, compteur et affichage de la **prochaine sortie**.

### Fiches film et série
- Détail (synopsis, genres, durée ou saisons/épisodes, note).
- Titres similaires.
- Commentaires de la communauté, avec note.
- Bouton de partage vers le fil social.

### Profil
- Pseudo, bio, avatar emoji ou **photo** (stockée en local, encodée en base64).
- Genre préféré.
- Statistiques et accès rapide via l'avatar de l'en-tête.
- Synchronisation Firestore (`profils/{uid}`) quand connecté.

### Social
- Fil des avis et recommandations.
- Découverte de membres et gestion des **relations de suivi**.
- Publication depuis l'onglet Social ou depuis une fiche.

### Authentification
- E-mail / mot de passe, inscription, réinitialisation.
- Connexion Google (web ; voir la réserve Android en [section 8](#8-android-build--installation)).
- « Continuer sans compte » en mode local.

---

## 2. Stack technique

| Technologie | Utilisation |
|---|---|
| Vue 3 + TypeScript | Interface (`<script setup lang="ts">`) |
| Ionic Vue 9 | Composants mobiles et navigation par onglets |
| Vue Router 5 | Routage (`/tabs/...`, `/movie/:id`, `/serie/:id`) |
| Capacitor 8.6 | Enveloppe native Android et plugins système |
| Vite 8 | Serveur de développement et build |
| Firebase 13 | Authentication + Cloud Firestore |
| Node.js + Express 5 | API proxy TMDB autonome (`api/`) |
| TMDB API | Catalogue films et séries (appelé uniquement par l'API) |
| Vitest / Playwright | Tests unitaires et end-to-end |
| ESLint / Prettier / vue-tsc | Qualité et typage |
| Android Studio + SDK 36 | Build et installation de l'APK |

**Node.js >= 22.12 requis.** Plugins Capacitor installés : `@capacitor/app`,
`@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/preferences`,
`@capacitor/status-bar`.

---

## 3. Structure du projet

```text
CineTracks/
├── app/
│   ├── android/                     # Projet natif Capacitor (généré)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CommentairesSection.vue
│   │   │   ├── CompteButton.vue
│   │   │   ├── EntetePage.vue
│   │   │   ├── MovieCard.vue
│   │   │   ├── MovieList.vue
│   │   │   ├── PublicationCard.vue
│   │   │   └── RatingStars.vue
│   │   ├── composables/
│   │   │   ├── useAuth.ts
│   │   │   ├── useAuthGuard.ts
│   │   │   ├── useBibliotheque.ts
│   │   │   ├── useCommentaires.ts
│   │   │   ├── useProfil.ts
│   │   │   ├── useSocial.ts
│   │   │   └── useSuivis.ts
│   │   ├── services/
│   │   │   ├── bibliothequeFirestore.ts
│   │   │   ├── commentairesFirestore.ts
│   │   │   ├── firebase.ts
│   │   │   ├── profilFirestore.ts
│   │   │   ├── socialFirestore.ts
│   │   │   ├── stockage.ts
│   │   │   ├── suivisFirestore.ts
│   │   │   └── tmdb.ts
│   │   ├── types/
│   │   │   ├── bibliotheque.ts
│   │   │   ├── commentaire.ts
│   │   │   ├── movie.ts
│   │   │   ├── profil.ts
│   │   │   ├── publication.ts
│   │   │   └── suivi.ts
│   │   ├── utils/{avatar,erreur,format}.ts
│   │   ├── views/
│   │   │   ├── TabsPage.vue
│   │   │   ├── DecouvertePage.vue
│   │   │   ├── AvenirPage.vue
│   │   │   ├── RecherchePage.vue
│   │   │   ├── BibliothequePage.vue
│   │   │   ├── SocialPage.vue
│   │   │   ├── ProfilPage.vue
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
│   │   ├── server.js               # démarrage HTTP
│   │   ├── app.js                  # routes Express + erreurs
│   │   └── tmdb.js                 # client TMDB + normalisation
│   ├── test/
│   ├── .env / .env.example
│   └── package.json
├── docs/                            # guides (voir section 11)
├── firebase.json
├── .firebaserc
├── firestore.rules
├── firestore.indexes.json
└── README.md
```

---

## 4. Prérequis

- **Node.js >= 22.12** et npm.
- **Android Studio** + **SDK Android** (`platform-tools`, `platforms;android-36`,
  `build-tools;36.0.0`) et **JDK 21** pour le build natif.
- Un compte **TMDB** pour la clé API.
- Un projet **Firebase** (facultatif : mode local sans configuration).
- Un téléphone Android avec le **débogage USB** activé, ou un émulateur.

> L'installation complète d'Android Studio et du SDK est détaillée dans
> [`docs/android-studio-configuration-cinet.md`](docs/android-studio-configuration-cinet.md).

---

## 5. Démarrage rapide

L'API et l'application se lancent séparément, dans deux terminaux.

```bash
# Terminal 1 — API
cd api
npm install
cp .env.example .env      # renseigner TMDB_API_KEY
npm run dev               # http://localhost:3000

# Terminal 2 — application
cd app
npm install
cp .env.example .env      # VITE_API_URL (+ variables Firebase si utilisées)
npm run dev               # http://localhost:8100
```

L'application web est disponible sur `http://localhost:8100`. Pour Android, voir
la [section 8](#8-android-build--installation).

Commandes utiles — API (`api/`) :

```bash
npm start          # démarrage sans watch
npm run dev        # redémarrage automatique
npm test           # tests Node (sans appel réel à TMDB)
```

Commandes utiles — application (`app/`) :

```bash
npm run dev        # serveur Vite
npm run build      # vue-tsc + build de production dans dist/
npm run preview    # prévisualiser le build
npm run test:unit  # tests Vitest
npm run test:e2e   # tests Playwright (navigateurs requis)
npm run lint       # ESLint + typecheck e2e + Prettier
npm run lint:fix   # corrections automatiques
```

---

## 6. Configuration

### 6.1 API et clé TMDB

La clé TMDB reste **côté serveur**. L'application n'appelle jamais TMDB
directement.

Fichier `api/.env` :

```dotenv
TMDB_API_KEY=ta_cle_tmdb
PORT=3000
TMDB_LANGUAGE=fr-FR
TMDB_TIMEOUT_MS=10000
CORS_ORIGIN=*
```

- `TMDB_API_KEY` : clé API v3 (https://www.themoviedb.org/settings/api).
- `CORS_ORIGIN` : `*` en développement, à restreindre en production.
- Sans clé, l'API démarre quand même : `/api/health` renvoie
  `tmdbConfigured: false` et les routes films répondent `503`.

Relancer l'API après toute modification : `npm run dev` dans `api/`.

### 6.2 Application

Fichier `app/.env` :

```dotenv
# URL de l'API CineTracks
VITE_API_URL=http://localhost:3000

# Configuration Firebase (facultative)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

⚠️ Les variables `VITE_*` sont **compilées** dans le build : après une modification
de `.env`, relancer `npm run build` (et `npx cap sync android` pour le natif).

**Sur téléphone physique**, `localhost` désigne le téléphone : mettre l'IP du PC
sur le réseau local, par exemple :

```dotenv
VITE_API_URL=http://192.168.88.176:3000
```

Alternative sans Wi-Fi (USB) :

```bash
adb reverse tcp:3000 tcp:3000
# puis VITE_API_URL=http://localhost:3000
```

### 6.3 Firebase

1. Créer un projet Firebase et ajouter une **application Web**.
2. Activer **Authentication > Sign-in method > E-mail / mot de passe** (et Google).
3. Pour Google, ajouter le domaine (`localhost` en développement) dans
   **Authentication > Settings > Authorized domains**.
4. Créer une base **Cloud Firestore**.
5. Copier la configuration Web dans `app/.env` (variables `VITE_FIREBASE_*`).
6. Redémarrer `npm run dev`.

Sans variables Firebase, l'application fonctionne en **mode local** : la
bibliothèque reste dans `Preferences` et la page « Ma liste » ne bloque pas.

> La connexion Google utilise `signInWithPopup`. Sur navigateur, autoriser les
> pop-ups. Dans une **WebView Android**, ce flux n'est pas fiable : il faudra un
> plugin natif (par exemple `@capacitor-firebase/authentication`).

### 6.4 Règles Firestore

Le fichier [`firestore.rules`](firestore.rules) définit les accès :

| Chemin | Accès |
|---|---|
| `users/{uid}/films/{id}` | propriétaire uniquement |
| `users/{uid}/suivis/{id}` | propriétaire uniquement |
| `profils/{uid}` | lecture publique, écriture propriétaire |
| `media/{mediaCle}/commentaires/{id}` | lecture publique, création authentifiée au nom de l'auteur |
| `publications/{id}` | lecture publique, création authentifiée au nom de l'auteur |
| `relations/{id}` | visible par les deux membres concernés |

Déploiement (à faire une fois le projet Firebase choisi) :

```bash
npm install -g firebase-tools
firebase login
firebase use --add              # sélectionner le projet
firebase deploy --only firestore:rules
```

> ⚠️ Les règles ne sont **pas encore déployées** sur le projet actuel : à faire
> avant une utilisation réelle de la synchronisation.

---

## 7. Routes

### 7.1 Application

| Route | Écran | Accès |
|---|---|---|
| `/` | redirection vers `/tabs/decouverte` | public |
| `/tabs/decouverte` | Découverte | public |
| `/tabs/a-venir` | À venir | public |
| `/tabs/recherche` | Recherche | public |
| `/tabs/bibliotheque` | Ma liste | **connecté** |
| `/tabs/social` | Social | public (publication : connecté) |
| `/tabs/profil` | Profil | public (accès via l'avatar) |
| `/movie/:id` | Fiche film | public |
| `/serie/:id` | Fiche série | public |
| `/connexion` | Connexion | invité |
| `/inscription` | Inscription | invité |
| `/login`, `/register` | redirections | — |

### 7.2 API (`api/`)

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/health` | état du serveur + présence de la clé TMDB |
| `GET` | `/api/movies/popular?page=` | films populaires |
| `GET` | `/api/movies/trending?page=` | tendances |
| `GET` | `/api/movies/upcoming?page=` | films à venir |
| `GET` | `/api/tv/upcoming?page=` | séries à venir |
| `GET` | `/api/search?q=&page=` | recherche films + séries |
| `GET` | `/api/movies/search?q=&page=` | recherche films |
| `GET` | `/api/movies/:id` | détail film |
| `GET` | `/api/movies/:id/similar` | films similaires |
| `GET` | `/api/tv/:id` | détail série |
| `GET` | `/api/tv/:id/similar` | séries similaires |

Codes d'erreur : `400` paramètre invalide, `404` route inconnue, `502` erreur
TMDB, `503` clé manquante, `504` délai dépassé.

Détails complets : [`api/README.md`](api/README.md).

---

## 8. Android (build & installation)

Le projet natif est déjà généré dans `app/android/` (Capacitor 8.6, `minSdk 24`,
`compileSdk`/`targetSdk` 36, `applicationId` `mg.nut.cinetracks`).

### 8.1 Pourquoi `androidScheme: 'http'`

`app/capacitor.config.ts` charge l'application en `http://localhost` :

```ts
server: {
  androidScheme: 'http',
},
```

Cela évite le blocage **« Mixed Content »** lorsque l'API locale est en `http://`.
`android:usesCleartextTraffic="true"` est également présent dans le manifeste.

> Changer de schéma change l'origine de l'app : la session Firebase locale est
> perdue, il faut se reconnecter une fois.

### 8.2 Construire l'APK debug

```bash
cd ~/Documents/Mobile/CineTracks/app
npm run build
npx cap sync android

cd ~/Documents/Mobile/CineTracks/app/android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug
```

APK produit :

```text
app/android/app/build/outputs/apk/debug/app-debug.apk
```

### 8.3 Installer sur le téléphone

```bash
adb devices   # le téléphone doit apparaître en "device"

adb install -r app/android/app/build/outputs/apk/debug/app-debug.apk

adb shell am force-stop mg.nut.cinetracks
adb shell monkey -p mg.nut.cinetracks -c android.intent.category.LAUNCHER 1
```

Sur Xiaomi/HyperOS, activer **Débogage USB** et **Installer via USB**. Si
l'installation renvoie `INSTALL_FAILED_USER_RESTRICTED`, voir le guide
d'installation (copie manuelle de l'APK possible).

### 8.4 Guides détaillés

- [`docs/android-studio-configuration-cinet.md`](docs/android-studio-configuration-cinet.md) — SDK, JDK, Gradle, IPv4/rendu logiciel.
- [`docs/installation-telephone-cinet.md`](docs/installation-telephone-cinet.md) — téléphone, `adb`, Xiaomi.
- [`docs/api-depannage-cinet.md`](docs/api-depannage-cinet.md) — IP, CORS, Mixed Content, pare-feu.
- [`docs/build-apk-cinet.md`](docs/build-apk-cinet.md) — build APK debug/release.
- [`docs/corrections-app-mobile-cinet.md`](docs/corrections-app-mobile-cinet.md) — récapitulatif des correctifs mobile.

---

## 9. Tests et qualité

```bash
# API
cd api && npm test

# Application
cd app
npm run test:unit
npm run test:e2e      # nécessite : npx playwright install
npm run lint
npm run build         # vérifie aussi le typage (vue-tsc)
```

- Tests unitaires : `app/tests/unit/`, `api/test/`.
- Tests end-to-end : `app/tests/e2e/` (Playwright).

---

## 10. Données locales et synchronisation

`@capacitor/preferences` sert de cache local :

| Clé | Contenu |
|---|---|
| `cinetracks.bibliotheque` | liste invité |
| `cinetracks.bibliotheque.<uid>` | liste d'un utilisateur |
| `cinetracks.profil` / `cinetracks.profil.<uid>` | profil |
| `cinetracks.suivis` / `cinetracks.suivis.<uid>` | sorties suivies |
| `cinetracks.commentaires.<mediaCle>` | cache des commentaires |

Fonctionnement :

- chargement immédiat du cache, puis écoute `onSnapshot` Firestore ;
- écritures document par document pour rester réactif ;
- premier instantané : fusion cloud + cache (Firestore prioritaire) ;
- films ajoutés sans compte migrés vers le compte à la connexion ;
- en cas d'échec réseau, la liste reste utilisable localement.

Structure des documents :

```text
users/{uid}/films/{movieId}       # bibliothèque
users/{uid}/suivis/{cle}          # sorties suivies
profils/{uid}                     # profil public
media/{mediaCle}/commentaires/{id} # commentaires
publications/{id}                 # fil social
relations/{id}                    # suivis entre membres
```

---

## 11. Documentation

| Document | Contenu |
|---|---|
| [`api/README.md`](api/README.md) | API TMDB, routes, configuration, tests |
| [`docs/build-apk-cinet.md`](docs/build-apk-cinet.md) | APK Android debug et release |
| [`docs/android-studio-configuration-cinet.md`](docs/android-studio-configuration-cinet.md) | Installation et configuration Android Studio |
| [`docs/installation-telephone-cinet.md`](docs/installation-telephone-cinet.md) | Installation sur téléphone, `adb`, Xiaomi |
| [`docs/api-depannage-cinet.md`](docs/api-depannage-cinet.md) | Dépannage API et Mixed Content |
| [`docs/corrections-app-mobile-cinet.md`](docs/corrections-app-mobile-cinet.md) | Corrections mobile appliquées |
| [`docs/guide-firebase-firestore-cinet.md`](docs/guide-firebase-firestore-cinet.md) | Guide Firebase / Firestore |
| [`docs/recapitulatif-ameliorations.md`](docs/recapitulatif-ameliorations.md) | Récapitulatif des fonctionnalités ajoutées |

---

## 12. Git et branches

- `main` : branche stable d'intégration (à jour sur `origin/main`).
- `dev` : branche de développement (à jour sur `origin/dev`).
- Branches de fonctionnalités : `androidstudio/harena`, `login/harena`,
  `login2/harena` (fusionnées dans `main`).

Workflow conseillé :

```bash
git checkout dev
git pull origin dev

# ... développement ...

git add .
git commit -m "feat: description courte"
git push origin dev
```

Puis fusion vers `main` :

```bash
git checkout main
git pull origin main
git merge dev
git push origin main
```

> `main` et `dev` ont actuellement le même contenu ; `main` contient en plus les
> commits de fusion.

---

## 13. Sécurité

- **Ne jamais committer** `app/.env` ni `api/.env` (ils sont ignorés par Git).
- La configuration Web Firebase est publique côté client : la sécurité repose sur
  les **règles Firestore**, pas sur le secret de ces valeurs.
- Ne pas exposer `TMDB_API_KEY` dans l'application : elle doit rester dans `api/.env`.
- Restreindre `CORS_ORIGIN` en production (au lieu de `*`).
- Signer l'APK de release et sauvegarder le keystore hors du dépôt.
- Vérifier qu'aucune vraie clé ne figure dans les fichiers `.env.example`.

---

## 14. Points restants

- [ ] Déployer `firestore.rules` sur le projet Firebase.
- [ ] Connexion Google native sur Android (plugin Capacitor Firebase Authentication).
- [ ] Générer et signer un APK de release pour la distribution.
- [ ] Nettoyer la branche `Noxx` (non fusionnée, contient encore un marqueur de conflit).
- [ ] Statistiques avancées et filtres supplémentaires (hors périmètre actuel).
- [ ] Nettoyer les caches de build si besoin (`~/.cache/yay/android-studio`, npm, Playwright).

---

## Ressources

- Ionic Vue : https://ionicframework.com/docs/vue/overview
- Vue 3 : https://vuejs.org/guide/introduction.html
- Capacitor : https://capacitorjs.com/docs
- Capacitor Android : https://capacitorjs.com/docs/android
- Firebase : https://firebase.google.com/docs/web/setup
- Firebase Auth : https://firebase.google.com/docs/auth
- Cloud Firestore : https://firebase.google.com/docs/firestore
- TMDB : https://developer.themoviedb.org/docs
- Android Studio : https://developer.android.com/studio
- Vite : https://vite.dev/guide/
