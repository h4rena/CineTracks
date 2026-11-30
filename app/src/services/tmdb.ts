import type { Genre, Movie, MovieDetail, MoviePage } from '@/types/movie';

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_URL = 'https://image.tmdb.org/t/p';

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

function normaliserFilm(valeur: unknown): Movie {
  if (!estObjet(valeur)) {
    throw new ErreurApi('Réponse TMDB inattendue.', 500);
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

function normaliserDetail(valeur: unknown): MovieDetail {
  const film = normaliserFilm(valeur);
  const donnees = valeur as Record<string, unknown>;
  const genres: Genre[] = Array.isArray(donnees.genres)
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

function normaliserPage(valeur: unknown): MoviePage {
  if (!estObjet(valeur)) {
    throw new ErreurApi('Réponse TMDB inattendue.', 500);
  }

  return {
    page: enNombre(valeur.page, 1),
    results: Array.isArray(valeur.results) ? valeur.results.map(normaliserFilm) : [],
    total_pages: enNombre(valeur.total_pages, 1),
    total_results: enNombre(valeur.total_results),
  };
}

async function requete<T>(chemin: string, params: Record<string, string | number> = {}): Promise<T> {
  const cle = (import.meta.env.VITE_TMDB_API_KEY ?? '').trim();

  if (!cle) {
    throw new ErreurApi('Clé TMDB manquante : renseigne VITE_TMDB_API_KEY dans app/.env puis relance le serveur.', 401);
  }

  const url = new URL(`${BASE_URL}${chemin}`);
  url.searchParams.set('api_key', cle);
  url.searchParams.set('language', 'fr-FR');
  for (const [nom, valeur] of Object.entries(params)) {
    url.searchParams.set(nom, String(valeur));
  }

  let reponse: Response;
  try {
    reponse = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ErreurApi('Impossible de joindre TMDB. Vérifie ta connexion.', 0);
  }

  if (!reponse.ok) {
    if (reponse.status === 401) {
      throw new ErreurApi('Clé TMDB invalide ou non autorisée.', 401);
    }
    throw new ErreurApi(`Erreur TMDB (${reponse.status}).`, reponse.status);
  }

  return (await reponse.json()) as T;
}

export default {
  async getPopulaires(page = 1): Promise<MoviePage> {
    return normaliserPage(await requete('/movie/popular', { page }));
  },

  async getTendances(page = 1): Promise<MoviePage> {
    return normaliserPage(await requete('/trending/movie/week', { page }));
  },

  async rechercher(requeteTexte: string, page = 1): Promise<MoviePage> {
    const texte = requeteTexte.trim();
    if (!texte) {
      return { page: 1, results: [], total_pages: 0, total_results: 0 };
    }
    return normaliserPage(await requete('/search/movie', { query: texte, page }));
  },

  async getDetail(id: number): Promise<MovieDetail> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErreurApi('Film introuvable.', 404);
    }
    return normaliserDetail(await requete(`/movie/${id}`));
  },

  async getSimilaires(id: number, page = 1): Promise<MoviePage> {
    return normaliserPage(await requete(`/movie/${id}/similar`, { page }));
  },
};
