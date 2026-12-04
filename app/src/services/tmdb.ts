import { ecrireCache, lireCache } from '@/services/cacheFilms';
import type { MovieDetail, MoviePage, TypeMedia } from '@/types/movie';

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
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

function construireUrl(chemin: string, params: Record<string, string | number> = {}): URL {
  const url = new URL(`${API_URL}${chemin}`);
  for (const [nom, valeur] of Object.entries(params)) {
    url.searchParams.set(nom, String(valeur));
  }
  return url;
}

function cleCache(chemin: string, params: Record<string, string | number> = {}): string {
  const url = construireUrl(chemin, params);
  const cheminNormalise = url.pathname.replace(/^\/+/, '').replace(/\//g, ':');
  const recherche = url.searchParams.toString();
  return recherche ? `${cheminNormalise}?${recherche}` : cheminNormalise;
}

function estHorsLigne(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function requete<T>(chemin: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = construireUrl(chemin, params);
  const cle = cleCache(chemin, params);

  if (estHorsLigne()) {
    const cache = await lireCache<T>(cle);
    if (cache) return cache;
    throw new ErreurApi("Mode hors ligne : aucune donnée enregistrée pour cette page.", 0);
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
      "Impossible de joindre l'API CineTracks. Vérifie ta connexion, ou consulte une page déjà enregistrée hors ligne.",
      0,
    );
  }

  if (!reponse.ok) {
    let message = `Erreur de l'API (${reponse.status}).`;
    try {
      const corps = (await reponse.json()) as { message?: unknown };
      if (typeof corps.message === 'string' && corps.message.trim()) {
        message = corps.message;
      }
    } catch {
      // Le corps n'est pas du JSON : on garde le message générique.
    }

    const cache = await lireCache<T>(cle);
    if (cache && reponse.status >= 500) return cache;
    throw new ErreurApi(message, reponse.status);
  }

  const donnees = (await reponse.json()) as T;
  void ecrireCache(cle, donnees);
  return donnees;
}

export default {
  async getPopulaires(page = 1): Promise<MoviePage> {
    return requete('/api/movies/popular', { page });
  },

  async getTendances(page = 1): Promise<MoviePage> {
    return requete('/api/movies/trending', { page });
  },

  async getFilmsAVenir(page = 1): Promise<MoviePage> {
    return requete('/api/movies/upcoming', { page });
  },

  async getSeriesAVenir(page = 1): Promise<MoviePage> {
    return requete('/api/tv/upcoming', { page });
  },

  async rechercher(requeteTexte: string, page = 1): Promise<MoviePage> {
    const texte = requeteTexte.trim();
    if (!texte) {
      return { page: 1, results: [], total_pages: 0, total_results: 0 };
    }
    return requete('/api/search', { q: texte, page });
  },

  async getDetail(id: number, type: TypeMedia = 'film'): Promise<MovieDetail> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErreurApi(type === 'serie' ? 'Série introuvable.' : 'Film introuvable.', 404);
    }
    return requete(type === 'serie' ? `/api/tv/${id}` : `/api/movies/${id}`);
  },

  async getSimilaires(id: number, type: TypeMedia = 'film', page = 1): Promise<MoviePage> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ErreurApi(type === 'serie' ? 'Série introuvable.' : 'Film introuvable.', 404);
    }
    const chemin = type === 'serie' ? `/api/tv/${id}/similar` : `/api/movies/${id}/similar`;
    return requete(chemin, { page });
  },
};
