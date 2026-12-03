# CineTracks — Récapitulatif des ajouts récents

> Branche : `dev`  
> Date : décembre 2026  
> État : changements non commités

Ce document récapitule l’ensemble des fonctionnalités et améliorations ajoutées récemment à l’application Ionic Vue **CineTracks**, ainsi que les points techniques restant à activer côté Firebase.

---

## Sommaire

1. [Navigation et interface](#1-navigation-et-interface)
2. [Recherche allégée](#2-recherche-allégée)
3. [Onglet À venir](#3-onglet-à-venir)
4. [Profil personnalisable et photo](#4-profil-personnalisable-et-photo)
5. [Commentaires sous les films et séries](#5-commentaires-sous-les-films-et-séries)
6. [Espace social](#6-espace-social)
7. [Fiches film et série](#7-fiches-film-et-série)
8. [API et données TMDB](#8-api-et-données-tmdb)
9. [Firebase et stockage local](#9-firebase-et-stockage-local)
10. [Fichiers ajoutés et modifiés](#10-fichiers-ajoutés-et-modifiés)
11. [Validations effectuées](#11-validations-effectuées)
12. [Point restant : déploiement Firestore](#12-point-restant--déploiement-firestore)

---

## 1. Navigation et interface

### Nouvelle navigation à 5 onglets

La barre d’onglets contient désormais :

| Onglet | Route | Rôle |
|---|---|---|
| Découverte | `/tabs/decouverte` | Films populaires et tendances |
| À venir | `/tabs/a-venir` | Sorties futures films et séries |
| Recherche | `/tabs/recherche` | Recherche multi films + séries |
| Ma liste | `/tabs/bibliotheque` | Bibliothèque personnelle |
| Social | `/tabs/social` | Fil, avis, membres et abonnements |

Le **Profil** est accessible via l’avatar du bouton de compte, ou directement via `/tabs/profil`.

### Design

- Palette sombre : `#14121A`, doré `#F2B84B`, terracotta et violet.
- En-tête commun via `EntetePage.vue` :
  - marque CineTracks ;
  - actions de compte ;
  - surtitre, titre et sous-titre.
- Segment actif transformé en pastille dorée pleine hauteur.
- Cartes films/séries, listes, étoiles de notation et pages d’authentification harmonisées.
- Responsive vérifié en **320 px**, **360 px** et **390 px**, sans débordement horizontal.

### Authentification

La logique existante du collègue est conservée :

- `useAuth.ts`
- `ConnexionPage.vue`
- `InscriptionPage.vue`
- Firebase Auth et Google.

---

## 2. Recherche allégée

- Suppression du bloc d’introduction devenu inutile.
- Textes adaptés aux **films et séries**.
- Placeholder mis à jour.
- Message d’état vide revu.
- Utilisation de la route API multi : `/api/search`.
- Les résultats affichent le type de média et ouvrent la bonne fiche :
  - `/movie/:id` pour un film ;
  - `/serie/:id` pour une série.

---

## 3. Onglet À venir

### Fonctionnalités

- Nouvelle page `AvenirPage.vue`.
- Filtres : **Tout**, **Films**, **Séries**, **Suivis**.
- Affichage de la prochaine sortie suivie.
- Suivi séparé de la bibliothèque classique.
- Clé de suivi : `mediaType-id` (exemple : `film-123`, `serie-1399`).
- Bouton marque-page sur les cartes pour suivre ou ne plus suivre une sortie.
- Badge du nombre de suivis dans la barre d’onglets.

### Données

- Les sorties à venir sont chargées via TMDB `discover` avec une date future :
  - `/api/movies/upcoming` ;
  - `/api/tv/upcoming`.
- Les résultats sont filtrés pour ne garder que les dates à venir.
- Les séries déjà diffusées n’affichent plus le bouton « Suivre la sortie » sur leur fiche.

### Persistance

- Cache local sans compte via `@capacitor/preferences`.
- Synchronisation Firestore si connecté :
  - `users/{uid}/suivis/{cle}`.

---

## 4. Profil personnalisable et photo

### Champs du profil

- Pseudo.
- Bio.
- Genre préféré.
- Avatar emoji de secours.
- **Photo de profil**.
- Statistiques :
  - films ;
  - à voir ;
  - vus ;
  - favoris ;
  - suivis.

### Photo de profil

Le parcours est disponible dans **Profil → Modifier** :

- bouton **« Changer la photo »** ;
- aperçu immédiat ;
- bouton **« Retirer la photo »** ;
- conservation de l’emoji comme avatar de secours.

Caractéristiques :

- formats acceptés : **JPG, PNG, WebP** ;
- taille maximale du fichier source : **10 Mo** ;
- recadrage centré en carré ;
- redimensionnement en **320 × 320** ;
- compression JPEG ;
- résultat limité à environ **400 Ko** pour rester compatible avec Firestore.

La photo s’affiche :

- sur la page **Profil** ;
- dans l’avatar de l’en-tête quand l’utilisateur est connecté ;
- dans le composeur et la liste des membres de **Social** ;
- dans les **publications** ;
- dans les **commentaires**.

### Stockage

- Profil local sans compte : `@capacitor/preferences`.
- Profil connecté : document Firestore `profils/{uid}`.
- Champ Firestore : `avatarPhoto`.
- Les publications et commentaires enregistrent un instantané `auteurPhoto` pour afficher la photo de l’auteur.

### Comportement local

- Le profil est accessible et modifiable sans compte.
- Un profil créé en mode invité est repris lors de la première connexion.
- Les anciens profils sans photo restent compatibles : la photo vaut `null` et l’emoji est utilisé.

---

## 5. Commentaires sous les films et séries

### Fonctionnalités

- Nouvelle section `CommentairesSection.vue` intégrée aux fiches film et série.
- Liste des avis de la communauté.
- Publication d’un avis avec :
  - texte ;
  - note sur 5 ;
  - auteur ;
  - avatar ou photo.
- Suppression de ses propres avis.
- Compteur d’avis.
- Date d’affichage en français.

### Règles d’accès

- Lecture publique des commentaires.
- Publication réservée aux utilisateurs connectés lorsque Firebase est configuré.
- Repli local si Firebase n’est pas configuré.
- En invité, les erreurs de permissions Firestore sont masquées et les avis locaux restent affichés.

### Stockage

- Firestore : `media/{mediaCle}/commentaires/{commentaireId}`.
- Local : `cinetracks.commentaires.{mediaType}-{mediaId}`.

---

## 6. Espace social

### Fonctionnalités

- Nouvelle page `SocialPage.vue` avec trois onglets :
  - **Fil** ;
  - **Découvrir** ;
  - **Membres**.
- Fil des publications.
- Composeur d’avis ou de recommandation.
- Recherche d’un film ou d’une série à recommander.
- Note optionnelle.
- Publication, affichage et suppression de ses propres publications.
- Liste des membres.
- Recherche de membres.
- Suivre / ne plus suivre un membre.
- Fil limité aux abonnements de l’utilisateur connecté.
- Invitation à se connecter pour les visiteurs.

### Partage depuis une fiche

Depuis une fiche film ou série :

1. Cliquer sur **« Partager mon avis »**.
2. La page Social s’ouvre avec le média prérempli.
3. Rédiger l’avis ou la recommandation.
4. Publier.

### Stockage

- Publications : `publications/{publicationId}`.
- Relations de suivi : `relations/{de}_{vers}`.
- Profils publics : `profils/{uid}`.

### Affichage

Les publications et les commentaires utilisent en priorité la photo de l’auteur, avec repli sur l’emoji.

---

## 7. Fiches film et série

La fiche `MovieDetailPage.vue` gère maintenant les deux types de médias.

### Films

- Ajout à la bibliothèque.
- Suivi de sortie si le film n’est pas encore sorti.
- Statut à voir / vu.
- Favoris.
- Note personnelle.
- Similaires.
- Partage vers Social.
- Commentaires.

### Séries

- Détail TMDB dédié : titre, synopsis, genres, durée, saisons, épisodes.
- Suivi de sortie uniquement si la série n’est pas encore diffusée.
- Similaires de séries.
- Partage vers Social.
- Commentaires.

### Routes

- `/movie/:id` avec `meta.typeMedia = 'film'`.
- `/serie/:id` avec `meta.typeMedia = 'serie'`.

---

## 8. API et données TMDB

### Nouvelles routes API

| Route | Description |
|---|---|
| `/api/movies/upcoming` | Films à venir via `discover/movie` |
| `/api/tv/upcoming` | Séries à venir via `discover/tv` |
| `/api/search` | Recherche multi films + séries |
| `/api/tv/:id` | Détail d’une série |
| `/api/tv/:id/similar` | Séries similaires |

Les routes existantes sont conservées :

- `/api/health`
- `/api/movies/popular`
- `/api/movies/trending`
- `/api/movies/search`
- `/api/movies/:id`
- `/api/movies/:id/similar`

### Normalisation

- Type commun `film` / `serie`.
- Les séries sont alignées sur les champs des films :
  - `name` → `title` ;
  - `first_air_date` → `release_date`.
- La recherche multi filtre uniquement les films et séries, en excluant les personnes.
- Les détails de séries exposent `saisons` et `episodes`.

### Client app

Le client `app/src/services/tmdb.ts` expose :

- `getFilmsAVenir()`
- `getSeriesAVenir()`
- `rechercher()` sur `/api/search`
- `getDetail(id, type)`
- `getSimilaires(id, type)`

---

## 9. Firebase et stockage local

### Collections Firestore

| Collection | Contenu | Accès |
|---|---|---|
| `users/{uid}/films/{filmId}` | Bibliothèque personnelle | Propriétaire uniquement |
| `users/{uid}/suivis/{suiviId}` | Sorties suivies | Propriétaire uniquement |
| `profils/{uid}` | Profil public | Lecture publique, écriture propriétaire |
| `media/{mediaId}/commentaires/{id}` | Avis sous un média | Lecture publique, écriture connectée |
| `publications/{id}` | Fil social | Lecture publique, écriture connectée |
| `relations/{de}_{vers}` | Abonnements entre membres | Lecture limitée aux intéressés |

### Champs importants

Profil :

- `uid`
- `pseudo`
- `bio`
- `avatar`
- `avatarPhoto`
- `genrePrefere`
- `misAJourLe`

Publication / commentaire :

- `auteurId`
- `auteurNom`
- `auteurAvatar`
- `auteurPhoto`
- `texte`
- `creeLe`
- selon le cas : `note`, `type`, `mediaType`, `mediaId`, `mediaTitre`, `mediaAffiche`.

### Stockage local

Clés principales :

- `cinetracks.profil`
- `cinetracks.profil.{uid}`
- `cinetracks.suivis`
- `cinetracks.suivis.{uid}`
- `cinetracks.commentaires.{mediaType}-{mediaId}`

Le stockage local sert de cache et permet d’utiliser l’application sans compte.

### Initialisation

`main.ts` restaure désormais au démarrage :

- l’authentification ;
- la bibliothèque ;
- les suivis ;
- le profil ;
- le social.

---

## 10. Fichiers ajoutés et modifiés

### Nouveaux composants

- `app/src/components/CommentairesSection.vue`
- `app/src/components/EntetePage.vue`
- `app/src/components/PublicationCard.vue`

### Nouveaux composables

- `app/src/composables/useCommentaires.ts`
- `app/src/composables/useProfil.ts`
- `app/src/composables/useSocial.ts`
- `app/src/composables/useSuivis.ts`

### Nouveaux services

- `app/src/services/commentairesFirestore.ts`
- `app/src/services/profilFirestore.ts`
- `app/src/services/socialFirestore.ts`
- `app/src/services/suivisFirestore.ts`

### Nouveaux types

- `app/src/types/commentaire.ts`
- `app/src/types/profil.ts`
- `app/src/types/publication.ts`
- `app/src/types/suivi.ts`

### Nouvelle utilité

- `app/src/utils/avatar.ts` : recadrage, redimensionnement et compression de la photo de profil.

### Nouvelles vues

- `app/src/views/AvenirPage.vue`
- `app/src/views/ProfilPage.vue`
- `app/src/views/SocialPage.vue`

### Nouveaux tests

- `app/tests/unit/nouveautes.spec.ts`
- Mise à jour de `app/tests/e2e/app.spec.ts`.

### Fichiers modifiés

App :

- `app/index.html`
- `app/src/main.ts`
- `app/src/router/index.ts`
- `app/src/theme/variables.css`
- `app/src/components/CompteButton.vue`
- `app/src/components/MovieCard.vue`
- `app/src/components/MovieList.vue`
- `app/src/components/RatingStars.vue`
- `app/src/services/tmdb.ts`
- `app/src/types/movie.ts`
- `app/src/views/BibliothequePage.vue`
- `app/src/views/ConnexionPage.vue`
- `app/src/views/DecouvertePage.vue`
- `app/src/views/InscriptionPage.vue`
- `app/src/views/MovieDetailPage.vue`
- `app/src/views/RecherchePage.vue`
- `app/src/views/TabsPage.vue`

API :

- `api/src/app.js`
- `api/src/tmdb.js`
- `api/test/app.test.js`
- `api/test/tmdb.test.js`

Firebase :

- `firestore.rules`

---

## 11. Validations effectuées

### Tests automatisés

- **API** : 20 tests passés.
- **App** : 9 tests unitaires passés.
- **Playwright e2e** : 3 tests passés.

### Qualité

- ESLint : OK.
- Typecheck e2e : OK.
- Prettier : OK.
- Build production : OK.

> Le build affiche seulement un avertissement non bloquant de chunk supérieur à 500 Ko.

### Vérifications manuelles

- Les 5 onglets s’affichent correctement.
- Pages À venir, Profil et Social vérifiées.
- Fiches film et série vérifiées.
- Recherche multi vérifiée avec films et séries.
- Filtres À venir vérifiés : Tout, Films, Séries, Suivis.
- Édition du profil et persistance après rechargement vérifiées.
- Upload, aperçu et retrait de la photo de profil vérifiés.
- Responsive vérifié en 320 / 360 / 390 px, sans débordement.
- Endpoints API vérifiés en direct :
  - `/api/movies/upcoming`
  - `/api/tv/upcoming`
  - `/api/search`
  - `/api/tv/:id`

---

## 12. Point restant : déploiement Firestore

Le fichier `firestore.rules` contient les nouvelles règles, mais elles ne sont **pas encore déployées** sur le projet Firebase `cinetracks-c07d6`.

Tant que ce déploiement n’est pas fait, les fonctionnalités connectées peuvent être refusées avec :

```text
Missing or insufficient permissions
```

Cela concerne notamment :

- la synchronisation du profil ;
- les suivis ;
- les commentaires ;
- les publications ;
- les relations d’abonnement.

### Déploiement

Depuis la racine du projet :

```bash
cd /home/harena/Documents/Mobile/CineTracks
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project cinetracks-c07d6
```

Alternative sans CLI :

**Firebase Console → Firestore Database → Règles → Publier**

Aucun index composite supplémentaire n’est nécessaire.

---

## Résumé court

CineTracks dispose maintenant de :

- une interface sombre dorée harmonisée ;
- une recherche multi films + séries allégée ;
- un onglet À venir avec suivi des sorties ;
- un profil personnalisable avec photo ;
- des commentaires sous les films et séries ;
- un espace social avec avis, recommandations, membres et abonnements ;
- une API étendue aux séries et aux sorties futures ;
- une persistance locale + Firestore ;
- des règles Firestore prêtes à être déployées.
