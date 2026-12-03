import type { TypeMedia } from '@/types/movie';
import { estPhotoProfil } from '@/types/profil';

export type TypePublication = 'avis' | 'recommandation';

export interface Publication {
  id: string;
  auteurId: string;
  auteurNom: string;
  auteurAvatar: string;
  auteurPhoto?: string | null;
  type: TypePublication;
  mediaType: TypeMedia;
  mediaId: number;
  mediaTitre: string;
  mediaAffiche: string | null;
  note: number | null;
  texte: string;
  creeLe: string;
}

export function estPublication(valeur: unknown): valeur is Publication {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const publication = valeur as Record<string, unknown>;
  return (
    typeof publication.id === 'string' &&
    typeof publication.auteurId === 'string' &&
    typeof publication.auteurNom === 'string' &&
    typeof publication.auteurAvatar === 'string' &&
    (publication.auteurPhoto === undefined ||
      publication.auteurPhoto === null ||
      typeof publication.auteurPhoto === 'string') &&
    (publication.type === 'avis' || publication.type === 'recommandation') &&
    (publication.mediaType === 'film' || publication.mediaType === 'serie') &&
    typeof publication.mediaId === 'number' &&
    typeof publication.mediaTitre === 'string' &&
    (publication.mediaAffiche === null || typeof publication.mediaAffiche === 'string') &&
    (publication.note === null || typeof publication.note === 'number') &&
    typeof publication.texte === 'string' &&
    typeof publication.creeLe === 'string'
  );
}

export function normaliserPublication(valeur: unknown, id: string): Publication | null {
  if (typeof valeur !== 'object' || valeur === null) return null;
  const source = valeur as Record<string, unknown>;
  const candidat: Publication = {
    id,
    auteurId: typeof source.auteurId === 'string' ? source.auteurId : 'inconnu',
    auteurNom: typeof source.auteurNom === 'string' ? source.auteurNom : 'Cinéphile',
    auteurAvatar: typeof source.auteurAvatar === 'string' ? source.auteurAvatar : '🎬',
    auteurPhoto: estPhotoProfil(source.auteurPhoto) ? source.auteurPhoto : null,
    type: source.type === 'recommandation' ? 'recommandation' : 'avis',
    mediaType: source.mediaType === 'serie' ? 'serie' : 'film',
    mediaId: typeof source.mediaId === 'number' ? source.mediaId : 0,
    mediaTitre: typeof source.mediaTitre === 'string' ? source.mediaTitre : 'Titre inconnu',
    mediaAffiche:
      source.mediaAffiche === null || typeof source.mediaAffiche === 'string' ? (source.mediaAffiche ?? null) : null,
    note: typeof source.note === 'number' ? source.note : null,
    texte: typeof source.texte === 'string' ? source.texte : '',
    creeLe: typeof source.creeLe === 'string' ? source.creeLe : new Date().toISOString(),
  };

  return estPublication(candidat) ? candidat : null;
}
