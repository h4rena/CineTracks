const BASE_URL = 'https://api.themoviedb.org/3';

export class ErreurTmdb extends Error {
  constructor(message, statut = 502, options) {
    super(message, options);
    this.name = 'ErreurTmdb';
    this.statut = statut;
  }
}

function estObjet(valeur) {
  return typeof valeur === 'object' && valeur !== null;
}

function enChaine(valeur, defaut = '') {
  return typeof valeur === 'string' ? valeur : defaut;
}

function enNombre(valeur, defaut = 0) {
  const nombre = Number(valeur);
  return Number.isFinite(nombre) ? nombre : defaut;
}

function enChemin(valeur) {
  return typeof valeur === 'string' && valeur.length > 0 ? valeur : null;
}

function enNombres(valeur) {
  return Array.isArray(valeur) ? valeur.filter((id) => typeof id === 'number') : [];
}

function typeDeMedia(valeur, defaut = 'film') {
  if (valeur.media_type === 'tv') return 'serie';
  if (valeur.media_type === 'movie') return 'film';
  return defaut === 'serie' ? 'serie' : 'film';
}

/**
 * Normalise un film ou une série vers une forme commune utilisée par l'app.
 * Les séries exposent `name` / `first_air_date` chez TMDB : on les aligne sur
 * `title` / `release_date` pour réutiliser les mêmes cartes et listes.
 */
export function normaliserMedia(valeur, typeDefaut = 'film') {
  if (!estObjet(valeur)) {
    throw new ErreurTmdb('Réponse TMDB inattendue.', 502);
  }

  const mediaType = typeDeMedia(valeur, typeDefaut);
  const estSerie = mediaType === 'serie';

  return {
    id: enNombre(valeur.id),
    media_type: mediaType,
    title: enChaine(estSerie ? (valeur.name ?? valeur.title) : (valeur.title ?? valeur.name), 'Titre inconnu'),
    overview: enChaine(valeur.overview),
    poster_path: enChemin(valeur.poster_path),
    backdrop_path: enChemin(valeur.backdrop_path),
    release_date: enChaine(estSerie ? (valeur.first_air_date ?? valeur.release_date) : valeur.release_date),
    vote_average: enNombre(valeur.vote_average),
    vote_count: enNombre(valeur.vote_count),
    genre_ids: enNombres(valeur.genre_ids),
  };
}

export function normaliserFilm(valeur) {
  return normaliserMedia(valeur, 'film');
}

function normaliserGenres(valeur) {
  return Array.isArray(valeur.genres)
    ? valeur.genres.filter(estObjet).map((genre) => ({ id: enNombre(genre.id), name: enChaine(genre.name, 'Genre') }))
    : [];
}

export function normaliserDetail(valeur) {
  const { genre_ids: _genreIds, ...film } = normaliserMedia(valeur, 'film');
  const donnees = valeur;
  const duree = enNombre(donnees.runtime, -1);

  return {
    ...film,
    tagline: enChaine(donnees.tagline),
    genres: normaliserGenres(donnees),
    runtime: duree > 0 ? duree : null,
    saisons: null,
    episodes: null,
  };
}

export function normaliserDetailSerie(valeur) {
  const { genre_ids: _genreIds, ...serie } = normaliserMedia(valeur, 'serie');
  const donnees = valeur;
  const durees = Array.isArray(donnees.episode_run_time) ? donnees.episode_run_time : [];
  const duree = enNombre(durees.find((item) => Number(item) > 0), -1);
  const saisons = enNombre(donnees.number_of_seasons, -1);
  const episodes = enNombre(donnees.number_of_episodes, -1);

  return {
    ...serie,
    tagline: enChaine(donnees.tagline),
    genres: normaliserGenres(donnees),
    runtime: duree > 0 ? duree : null,
    saisons: saisons >= 0 ? saisons : null,
    episodes: episodes >= 0 ? episodes : null,
  };
}

export function normaliserPage(valeur, typeDefaut = 'film') {
  if (!estObjet(valeur)) {
    throw new ErreurTmdb('Réponse TMDB inattendue.', 502);
  }

  return {
    page: enNombre(valeur.page, 1),
    results: Array.isArray(valeur.results)
      ? valeur.results.map((resultat) => normaliserMedia(resultat, typeDefaut))
      : [],
    total_pages: enNombre(valeur.total_pages, 1),
    total_results: enNombre(valeur.total_results),
  };
}

/** Recherche multi : on ne garde que les films et les séries. */
export function normaliserRecherche(valeur) {
  if (!estObjet(valeur)) {
    throw new ErreurTmdb('Réponse TMDB inattendue.', 502);
  }

  const resultats = Array.isArray(valeur.results)
    ? valeur.results
        .filter((resultat) => estObjet(resultat) && (resultat.media_type === 'movie' || resultat.media_type === 'tv'))
        .map((resultat) => normaliserMedia(resultat))
    : [];

  return {
    page: enNombre(valeur.page, 1),
    results: resultats,
    total_pages: enNombre(valeur.total_pages, 1),
    total_results: enNombre(valeur.total_results),
  };
}

function pageVide() {
  return { page: 1, results: [], total_pages: 0, total_results: 0 };
}

/**
 * Crée un client TMDB autonome.
 * Les dépendances sont injectables pour faciliter les tests.
 */
export function creerTmdb({
  apiKey = '',
  language = 'fr-FR',
  timeoutMs = 10000,
  baseUrl = BASE_URL,
  fetchImpl = globalThis.fetch,
} = {}) {
  const cle = String(apiKey ?? '').trim();

  async function requete(chemin, params = {}) {
    if (!cle) {
      throw new ErreurTmdb(
        'Clé TMDB manquante : renseigne TMDB_API_KEY dans api/.env puis relance le serveur.',
        503,
      );
    }

    const url = new URL(`${baseUrl}${chemin}`);
    url.searchParams.set('api_key', cle);
    url.searchParams.set('language', language);
    for (const [nom, valeur] of Object.entries(params)) {
      url.searchParams.set(nom, String(valeur));
    }

    let reponse;
    try {
      reponse = await fetchImpl(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (erreur) {
      if (erreur?.name === 'TimeoutError' || erreur?.name === 'AbortError') {
        throw new ErreurTmdb('TMDB met trop de temps à répondre.', 504, { cause: erreur });
      }
      throw new ErreurTmdb('Impossible de joindre TMDB. Vérifie la connexion du serveur.', 502, {
        cause: erreur,
      });
    }

    if (!reponse.ok) {
      if (reponse.status === 401) {
        throw new ErreurTmdb('Clé TMDB invalide ou non autorisée.', 502);
      }
      throw new ErreurTmdb(`Erreur TMDB (${reponse.status}).`, 502);
    }

    try {
      return await reponse.json();
    } catch (erreur) {
      throw new ErreurTmdb('Réponse TMDB illisible.', 502, { cause: erreur });
    }
  }

  return {
    configured: Boolean(cle),

    async getPopulaires(page = 1) {
      return normaliserPage(await requete('/movie/popular', { page }));
    },

    async getTendances(page = 1) {
      return normaliserPage(await requete('/trending/movie/week', { page }));
    },

    async getFilmsAVenir(page = 1) {
      const aujourdHui = new Date().toISOString().slice(0, 10);
      return normaliserPage(
        await requete('/discover/movie', {
          page,
          sort_by: 'popularity.desc',
          'primary_release_date.gte': aujourdHui,
          include_adult: false,
        }),
      );
    },

    async getSeriesAVenir(page = 1) {
      const aujourdHui = new Date().toISOString().slice(0, 10);
      return normaliserPage(
        await requete('/discover/tv', {
          page,
          sort_by: 'popularity.desc',
          'first_air_date.gte': aujourdHui,
          with_original_language: 'en|fr',
          include_adult: false,
        }),
        'serie',
      );
    },

    async rechercher(texte, page = 1) {
      const recherche = String(texte ?? '').trim();
      if (!recherche) return pageVide();
      return normaliserPage(await requete('/search/movie', { query: recherche, page }));
    },

    async rechercherMulti(texte, page = 1) {
      const recherche = String(texte ?? '').trim();
      if (!recherche) return pageVide();
      return normaliserRecherche(await requete('/search/multi', { query: recherche, page, include_adult: false }));
    },

    async getDetail(id) {
      return normaliserDetail(await requete(`/movie/${id}`));
    },

    async getDetailSerie(id) {
      return normaliserDetailSerie(await requete(`/tv/${id}`));
    },

    async getSimilaires(id, page = 1) {
      return normaliserPage(await requete(`/movie/${id}/similar`, { page }));
    },

    async getSimilairesSerie(id, page = 1) {
      return normaliserPage(await requete(`/tv/${id}/similar`, { page }), 'serie');
    },
  };
}
