import { ecrireCache, lireCache } from '@/services/cacheFilms';
import type { Genre, Movie, MovieDetail, MoviePage, TypeMedia } from '@/types/movie';

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_URL = 'https://image.tmdb.org/t/p';
const CLE_TMDB = String(import.meta.env.VITE_TMDB_API_KEY ?? '').trim();
const LANGUE_TMDB = String(import.meta.env.VITE_TMDB_LANGUAGE ?? 'fr-FR').trim() || 'fr-FR';

export class ErreurApi extends Error {
  constructor(
    message: string,
    public statut: number,
  ) {
    super(message);
  }
}

type TailleImage = 'w185' | 'w342' | 'w500' | 'w780' | 'original';

export function urlImage(chemin: string | null, taille: TailleImage = 'w500'): string | undefined {
  return chemin ? `${IMAGE_URL}/${taille}${chemin}` : undefined;
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null;
}

function enChaine(valeur: unknown, defaut = ''): string {
  return typeof valeur === 'string' ? valeur : defaut;
}

function enNombre(valeur: unknown, defaut = 0): number {
  const nombre = Number(valeur);
  return Number.isFinite(nombre) ? nombre : defaut;
}

function enChemin(valeur: unknown): string | null {
  return typeof valeur === 'string' && valeur.length > 0 ? valeur : null;
}

function enNombres(valeur: unknown): number[] {
  return Array.isArray(valeur) ? valeur.filter((id): id is number => typeof id === 'number') : [];
}

function typeDeMedia(valeur: Record<string, unknown>, defaut: TypeMedia = 'film'): TypeMedia {
  if (valeur.media_type === 'tv') return 'serie';
  if (valeur.media_type === 'movie') return 'film';
  return defaut === 'serie' ? 'serie' : 'film';
}

function normaliserMedia(valeur: unknown, typeDefaut: TypeMedia = 'film'): Movie {
  if (!estObjet(valeur)) throw new ErreurApi('Réponse TMDB inattendue.', 502);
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

function normaliserGenres(valeur: unknown): Genre[] {
  if (!estObjet(valeur) || !Array.isArray(valeur.genres)) return [];
  return valeur.genres.filter(estObjet).map((genre) => ({
    id: enNombre(genre.id),
    name: enChaine(genre.name, 'Genre'),
  }));
}

function normaliserDetail(valeur: unknown): MovieDetail {
  const media = normaliserMedia(valeur, 'film');
  const { genre_ids: _genreIds, ...film } = media;
  const source = estObjet(valeur) ? valeur : {};
  const duree = enNombre(source.runtime, -1);
  return {
    ...film,
    tagline: enChaine(source.tagline),
    genres: normaliserGenres(source),
    runtime: duree > 0 ? duree : null,
    saisons: null,
    episodes: null,
  };
}

function normaliserDetailSerie(valeur: unknown): MovieDetail {
  const media = normaliserMedia(valeur, 'serie');
  const { genre_ids: _genreIds, ...serie } = media;
  const source = estObjet(valeur) ? valeur : {};
  const durees = Array.isArray(source.episode_run_time) ? source.episode_run_time : [];
  const duree = enNombre(durees.find((item) => Number(item) > 0), -1);
  const saisons = enNombre(source.number_of_seasons, -1);
  const episodes = enNombre(source.number_of_episodes, -1);
  return {
    ...serie,
    tagline: enChaine(source.tagline),
    genres: normaliserGenres(source),
    runtime: duree > 0 ? duree : null,
    saisons: saisons >= 0 ? saisons : null,
    episodes: episodes >= 0 ? episodes : null,
  };
}

function normaliserPage(valeur: unknown, typeDefaut: TypeMedia = 'film'): MoviePage {
  if (!estObjet(valeur)) throw new ErreurApi('Réponse TMDB inattendue.', 502);
  return {
    page: enNombre(valeur.page, 1),
    results: Array.isArray(valeur.results)
      ? valeur.results.map((resultat) => normaliserMedia(resultat, typeDefaut))
      : [],
    total_pages: enNombre(valeur.total_pages, 1),
    total_results: enNombre(valeur.total_results),
  };
}

function normaliserRecherche(valeur: unknown): MoviePage {
  if (!estObjet(valeur)) throw new ErreurApi('Réponse TMDB inattendue.', 502);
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

function pageVide(): MoviePage {
  return { page: 1, results: [], total_pages: 0, total_results: 0 };
}

function construireUrl(chemin: string, params: Record<string, string | number> = {}): URL {
  const url = new URL(`${BASE_URL}${chemin}`);
  if (CLE_TMDB) url.searchParams.set('api_key', CLE_TMDB);
  url.searchParams.set('language', LANGUE_TMDB);
  for (const [nom, valeur] of Object.entries(params)) url.searchParams.set(nom, String(valeur));
  return url;
}

function cleCache(chemin: string, params: Record<string, string | number> = {}): string {
  const url = construireUrl(chemin, params);
  url.searchParams.delete('api_key'); // ne pas stocker la clé dans la clé de cache
  const cheminNormalise = url.pathname.replace(/^\/+/, '').replace(/\//g, ':');
  const recherche = url.searchParams.toString();
  return recherche ? `${cheminNormalise}?${recherche}` : cheminNormalise;
}

function estHorsLigne(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function requeteBrute<T>(chemin: string, params: Record<string, string | number> = {}): Promise<T> {
  if (!CLE_TMDB) {
    throw new ErreurApi(
      'Clé TMDB manquante : renseigne VITE_TMDB_API_KEY dans app/.env puis relance le build.',
      503,
    );
  }

  const url = construireUrl(chemin, params);
  const cle = cleCache(chemin, params);

  if (estHorsLigne()) {
    const cache = await lireCache<T>(cle);
    if (cache) return cache;
    throw new ErreurApi('Mode hors ligne : aucune donnée enregistrée pour cette page.', 0);
  }

  let reponse: Response;
  try {
    reponse = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    const cache = await lireCache<T>(cle);
    if (cache) return cache;
    throw new ErreurApi(
      "Impossible de joindre TMDB. Vérifie ta connexion, ou consulte une page déjà enregistrée hors ligne.",
      0,
    );
  }

  if (!reponse.ok) {
    let message = `Erreur TMDB (${reponse.status}).`;
    if (reponse.status === 401) message = 'Clé TMDB invalide ou non autorisée.';

    const cache = await lireCache<T>(cle);
    if (cache && reponse.status >= 500) return cache;
    throw new ErreurApi(message, reponse.status >= 500 ? 502 : reponse.status);
  }

  const donnees = (await reponse.json()) as T;
  void ecrireCache(cle, donnees);
  return donnees;
}

export default {
  async getPopulaires(page = 1): Promise<MoviePage> {
    return normaliserPage(await requeteBrute('/movie/popular', { page }));
  },

  async getTendances(page = 1): Promise<MoviePage> {
    return normaliserPage(await requeteBrute('/trending/movie/week', { page }));
  },

  async getFilmsAVenir(page = 1): Promise<MoviePage> {
    const aujourdHui = new Date().toISOString().slice(0, 10);
    return normaliserPage(
      await requeteBrute('/discover/movie', {
        page,
        sort_by: 'popularity.desc',
        'primary_release_date.gte': aujourdHui,
        include_adult: 'false',
      }),
    );
  },

  async getSeriesAVenir(page = 1): Promise<MoviePage> {
    const aujourdHui = new Date().toISOString().slice(0, 10);
    return normaliserPage(
      await requeteBrute('/discover/tv', {
        page,
        sort_by: 'popularity.desc',
        'first_air_date.gte': aujourdHui,
        include_adult: 'false',
      }),
      'serie',
    );
  },

  async rechercher(requeteTexte: string, page = 1): Promise<MoviePage> {
    const texte = requeteTexte.trim();
    if (!texte) return pageVide();
    return normaliserRecherche(await requeteBrute('/search/multi', { query: texte, page, include_adult: 'false' }));
  },

  async getDetail(id: number, type: TypeMedia = 'film'): Promise<MovieDetail> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErreurApi(type === 'serie' ? 'Série introuvable.' : 'Film introuvable.', 404);
    }
    if (type === 'serie') return normaliserDetailSerie(await requeteBrute(`/tv/${id}`));
    return normaliserDetail(await requeteBrute(`/movie/${id}`));
  },

  async getSimilaires(id: number, type: TypeMedia = 'film', page = 1): Promise<MoviePage> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErreurApi(type === 'serie' ? 'Série introuvable.' : 'Film introuvable.', 404);
    }
    if (type === 'serie') {
      return normaliserPage(await requeteBrute(`/tv/${id}/similar`, { page }), 'serie');
    }
    return normaliserPage(await requeteBrute(`/movie/${id}/similar`, { page }));
  },
};
