# CineTracks API

API proxy autonome pour TMDB. Elle garde la clé TMDB côté serveur, normalise les réponses et expose une interface stable à l'application Ionic.

## Prérequis

- Node.js >= 22.12
- Une clé API TMDB v3 : https://www.themoviedb.org/settings/api

## Installation

```bash
cd api
npm install
cp .env.example .env
# Renseigner TMDB_API_KEY dans .env
```

## Lancement

```bash
npm start        # démarrage simple
npm run dev      # redémarrage automatique à chaque modification
```

Le serveur écoute par défaut sur `http://localhost:3000`.

Vérification :

```bash
curl http://localhost:3000/api/health
# {"status":"ok","service":"cinetracks-api","tmdbConfigured":true}
```

## Configuration (`api/.env`)

| Variable | Défaut | Description |
|---|---|---|
| `TMDB_API_KEY` | — | Clé TMDB v3 (obligatoire pour les routes films) |
| `PORT` | `3000` | Port d'écoute |
| `TMDB_LANGUAGE` | `fr-FR` | Langue des réponses TMDB |
| `TMDB_TIMEOUT_MS` | `10000` | Délai maximal d'une requête TMDB |
| `CORS_ORIGIN` | `*` | Origines autorisées, séparées par des virgules |

En production, restreindre `CORS_ORIGIN` aux origines réelles de l'application.

## Routes

| Méthode | Route | Paramètres | Description |
|---|---|---|---|
| `GET` | `/api/health` | — | État du serveur et présence de la clé TMDB |
| `GET` | `/api/movies/popular` | `page` | Films populaires |
| `GET` | `/api/movies/trending` | `page` | Tendances de la semaine |
| `GET` | `/api/movies/search` | `q`, `page` | Recherche par titre |
| `GET` | `/api/movies/:id` | — | Détail d'un film |
| `GET` | `/api/movies/:id/similar` | `page` | Films similaires |

Exemples :

```bash
curl "http://localhost:3000/api/movies/popular?page=1"
curl "http://localhost:3000/api/movies/search?q=alien&page=1"
curl "http://localhost:3000/api/movies/348"
```

Les erreurs renvoient un JSON `{ "message": "..." }` avec un statut HTTP explicite :

- `400` : paramètre invalide ;
- `404` : route inconnue ;
- `502` : erreur TMDB (clé invalide, panne distante) ;
- `503` : clé TMDB manquante ;
- `504` : délai TMDB dépassé.

## Connexion de l'application

Dans `app/.env` :

```dotenv
VITE_API_URL=http://localhost:3000
```

Puis relancer `npm run dev` dans `app/`.

- Émulateur Android : utiliser `http://10.0.2.2:3000`.
- Appareil physique : utiliser l'adresse IP locale de la machine, par exemple `http://192.168.1.20:3000`.

## Tests

```bash
npm test
```

Les tests utilisent le lanceur intégré de Node (`node --test`) et n'appellent pas TMDB.
