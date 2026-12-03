import type { TypeMedia } from '@/types/movie';

export interface SuiviMedia {
  cle: string;
  mediaType: TypeMedia;
  id: number;
  titre: string;
  affiche: string | null;
  dateSortie: string;
  suiviLe: string;
}

export function cleSuivi(mediaType: TypeMedia, id: number): string {
  return `${mediaType}-${id}`;
}

export function estSuiviMedia(valeur: unknown): valeur is SuiviMedia {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const suivi = valeur as Record<string, unknown>;
  return (
    typeof suivi.cle === 'string' &&
    (suivi.mediaType === 'film' || suivi.mediaType === 'serie') &&
    typeof suivi.id === 'number' &&
    Number.isFinite(suivi.id) &&
    typeof suivi.titre === 'string' &&
    (suivi.affiche === null || typeof suivi.affiche === 'string') &&
    typeof suivi.dateSortie === 'string' &&
    typeof suivi.suiviLe === 'string'
  );
}

export function normaliserSuivi(valeur: unknown, cleDocument?: string): SuiviMedia | null {
  if (typeof valeur !== 'object' || valeur === null) return null;

  const source = valeur as Record<string, unknown>;
  const cle = typeof source.cle === 'string' ? source.cle : cleDocument;
  if (!cle) return null;

  const [typeDepuisCle, idDepuisCle] = cle.split('-');
  const mediaType = source.mediaType === 'serie' ? 'serie' : source.mediaType === 'film' ? 'film' : typeDepuisCle;
  const id = typeof source.id === 'number' ? source.id : Number(idDepuisCle);

  const candidat: SuiviMedia = {
    cle,
    mediaType: mediaType === 'serie' ? 'serie' : 'film',
    id,
    titre: typeof source.titre === 'string' ? source.titre : 'Titre inconnu',
    affiche: source.affiche === null || typeof source.affiche === 'string' ? (source.affiche ?? null) : null,
    dateSortie: typeof source.dateSortie === 'string' ? source.dateSortie : '',
    suiviLe: typeof source.suiviLe === 'string' ? source.suiviLe : new Date().toISOString(),
  };

  return estSuiviMedia(candidat) ? candidat : null;
}
