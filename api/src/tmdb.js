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

export function normaliserFilm(valeur) {
  if (!estObjet(valeur)) {
    throw new ErreurTmdb('Réponse TMDB inattendue.', 502);
  }

  return {
    id: enNombre(valeur.id),
    title: enChaine(valeur.title, 'Titre inconnu'),
    overview: enChaine(valeur.overview),
    poster_path: enChemin(valeur.poster_path),
    backdrop_path: enChemin(valeur.backdrop_path),
    release_date: enChaine(valeur.release_date),
    vote_average: enNombre(valeur.vote_average),
    vote_count: enNombre(valeur.vote_count),
    genre_ids: enNombres(valeur.genre_ids),
  };
}

export function normaliserDetail(valeur) {
  const { genre_ids: _genreIds, ...film } = normaliserFilm(valeur);
  const donnees = valeur;
  const genres = Array.isArray(donnees.genres)
    ? donnees.genres.filter(estObjet).map((genre) => ({ id: enNombre(genre.id), name: enChaine(genre.name, 'Genre') }))
    : [];
  const duree = enNombre(donnees.runtime, -1);

  return {
    ...film,
    tagline: enChaine(donnees.tagline),
    genres,
    runtime: duree > 0 ? duree : null,
  };
}

export function normaliserPage(valeur) {
  if (!estObjet(valeur)) {
    throw new ErreurTmdb('Réponse TMDB inattendue.', 502);
  }

  return {
    page: enNombre(valeur.page, 1),
    results: Array.isArray(valeur.results) ? valeur.results.map(normaliserFilm) : [],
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

    async rechercher(texte, page = 1) {
      const recherche = String(texte ?? '').trim();
      if (!recherche) return pageVide();
      return normaliserPage(await requete('/search/movie', { query: recherche, page }));
    },

    async getDetail(id) {
      return normaliserDetail(await requete(`/movie/${id}`));
    },

    async getSimilaires(id, page = 1) {
      return normaliserPage(await requete(`/movie/${id}/similar`, { page }));
    },
  };
}
