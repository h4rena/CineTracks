# TMDB direct + hors ligne SQLite — Guide simple

Ce document explique **ce qui a changé** pour que l'application fonctionne :
- **n'importe où** (4G, autre Wi-Fi, pas le même réseau que le PC) ;
- **hors ligne** pour les pages déjà consultées.

---

## 1. Le problème avant

Avant, l'application ne parlait pas directement à TMDB :

```text
Téléphone → API CineTracks (PC, 192.168.88.176:3000) → TMDB
```

Conséquences :
- si le téléphone n'était pas sur le **même Wi-Fi** que le PC, l'app ne pouvait pas joindre l'API ;
- si le PC ou l'API était éteint, l'app ne pouvait pas charger TMDB ;
- le cache ne suffisait pas pour du nouveau contenu.

---

## 2. La solution appliquée

L'application appelle maintenant **TMDB directement** :

```text
Téléphone (Wi-Fi / 4G / autre réseau) → https://api.themoviedb.org/3 → TMDB
```

Et quand il n'y a pas de réseau, l'app utilise un cache local **SQLite** :

```text
Requête TMDB
  ├─ en ligne  → réponse TMDB → sauvegarde dans SQLite → affichage
  └─ hors ligne / erreur réseau → lecture SQLite → affichage (si déjà consulté)
```

---

## 3. Ce qui a été modifié

### 3.1 App — appel TMDB direct

| Fichier | Changement |
|---|---|
| `app/src/services/tmdb.ts` | Appelle TMDB directement (`https://api.themoviedb.org/3`) avec `VITE_TMDB_API_KEY`. Garde la même interface pour les vues. Intègre la normalisation des données TMDB. |
| `app/.env` | Remplace `VITE_API_URL` par `VITE_TMDB_API_KEY` et `VITE_TMDB_LANGUAGE`. |
| `app/.env.example` | Mis à jour avec les variables TMDB. |
| `app/src/vite-env.d.ts` | Types mis à jour (`VITE_TMDB_API_KEY`, `VITE_TMDB_LANGUAGE`). |

### 3.2 App — hors ligne SQLite

| Fichier | Changement |
|---|---|
| `app/src/services/cacheFilms.ts` | Nouveau service de cache SQLite (`@capacitor-community/sqlite`). Base `cinetracks_cache`, table `reponses_api`. |
| `app/src/composables/useReseau.ts` | Nouveau composable pour détecter `online/offline`. |
| `app/src/components/BadgeReseau.vue` | Nouveau badge **En ligne / Hors ligne**. |
| `app/src/components/EntetePage.vue` | Affiche le badge réseau. |
| `app/src/views/MovieDetailPage.vue` | Affiche le badge réseau dans la fiche détail. |
| `app/package.json` | Ajout de `@capacitor-community/sqlite`. |
| `app/android/*` | Sync Capacitor : plugin SQLite natif ajouté. |

### 3.3 Ce qui n'a pas été modifié

- Les vues/pages n'ont pas eu besoin d'être réécrites : `tmdb.ts` garde la même interface.
- Firebase, bibliothèque, profil, social, suivis : inchangés.
- Le dossier `api/` existe encore, mais **l'app ne l'utilise plus** pour TMDB.

---

## 4. Ce qui a été modifié côté API

**Aucune modification fonctionnelle nécessaire dans `api/`.**

L'API Express/TMDB (`api/src/tmdb.js`, `api/src/app.js`, `api/src/server.js`) est toujours là, mais l'application mobile n'en dépend plus pour charger les films/séries.

Tu peux :
- la garder comme référence ou pour un usage web local ;
- ou ne plus la lancer pour le mobile.

> Important : ne pas committer `api/.env` ni `app/.env` (contiennent des clés).

---

## 5. Variables d'environnement

### `app/.env` (utilisé par l'app)

```dotenv
# TMDB direct (pas d'API proxy locale requise)
VITE_TMDB_API_KEY=ta_cle_tmdb
VITE_TMDB_LANGUAGE=fr-FR

# Firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

> Les variables `VITE_*` sont compilées dans l'app. Après modification : rebuild obligatoire.

---

## 6. Build complet (à refaire après changement)

Depuis la racine du projet :

```bash
cd /home/harena/Documents/Mobile/CineTracks/app

# 1) Build web
npm run build

# 2) Sync Capacitor/Android
npx cap sync android

# 3) Build APK debug
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./gradlew assembleDebug

# 4) Installer sur le téléphone
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

APK généré :

```text
app/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 7. Vérifier que ça marche

### Test “n'importe quel réseau”
1. Installer l'APK.
2. Mettre le téléphone en **4G** ou sur un **autre Wi-Fi**.
3. Ouvrir l'app : films/séries doivent se charger (TMDB direct).

### Test hors ligne
1. Ouvrir l'app en ligne et consulter quelques pages (Découverte, À venir, une fiche).
2. Couper le réseau (mode avion / Wi-Fi + données coupés).
3. Rouvrir les pages déjà consultées : les données doivent s'afficher.
4. Le badge doit passer à **Hors ligne**.

### Limite hors ligne
- Une page **jamais consultée** ne peut pas être inventée hors ligne.
- Les **affiches TMDB** peuvent manquer hors ligne si elles ne sont pas déjà dans le cache du WebView.
- La recherche hors ligne ne marche que pour des requêtes déjà mises en cache.

---

## 8. Sécurité (projet perso/école)

- La clé TMDB est **embarquée dans l'APK** : acceptable pour un projet perso/école, pas idéal en production.
- Utiliser une **clé TMDB dédiée/révocable**.
- Ne jamais committer `app/.env` ou `api/.env`.
- Vérifier que `app/.env.example` ne contient pas de vraie clé.

---

## 9. Résumé rapide

| Avant | Après |
|---|---|
| App → API locale PC → TMDB | App → TMDB direct |
| Marche seulement sur le même réseau | Marche sur Wi-Fi/4G/autre réseau |
| Dépend du PC allumé | Dépend seulement d'Internet |
| Pas de fallback hors ligne catalogue | Cache SQLite pour pages déjà consultées |
| Badge réseau absent | Badge **En ligne / Hors ligne** |
