export type TypeMedia = 'film' | 'serie';

export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  media_type?: TypeMedia;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
}

export interface MovieDetail extends Omit<Movie, 'genre_ids'> {
  tagline: string;
  genres: Genre[];
  runtime: number | null;
  saisons?: number | null;
  episodes?: number | null;
}

export interface MoviePage {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}

export function typeDeMedia(media: Pick<Movie, 'media_type'>): TypeMedia {
  return media.media_type === 'serie' ? 'serie' : 'film';
}

export function cheminMedia(media: Pick<Movie, 'id' | 'media_type'>): string {
  return typeDeMedia(media) === 'serie' ? `/serie/${media.id}` : `/movie/${media.id}`;
}
