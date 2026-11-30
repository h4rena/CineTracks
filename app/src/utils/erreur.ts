import { ErreurApi } from '@/services/tmdb';

export function messageErreur(erreur: unknown): string {
  return erreur instanceof ErreurApi ? erreur.message : 'Une erreur est survenue.';
}
