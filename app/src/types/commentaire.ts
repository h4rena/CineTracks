import { estPhotoProfil } from '@/types/profil';

export interface Commentaire {
  id: string;
  auteurId: string;
  auteurNom: string;
  auteurAvatar: string;
  auteurPhoto?: string | null;
  note: number | null;
  texte: string;
  creeLe: string;
}

export function estCommentaire(valeur: unknown): valeur is Commentaire {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const commentaire = valeur as Record<string, unknown>;
  return (
    typeof commentaire.id === 'string' &&
    typeof commentaire.auteurId === 'string' &&
    typeof commentaire.auteurNom === 'string' &&
    typeof commentaire.auteurAvatar === 'string' &&
    (commentaire.auteurPhoto === undefined ||
      commentaire.auteurPhoto === null ||
      typeof commentaire.auteurPhoto === 'string') &&
    (commentaire.note === null || typeof commentaire.note === 'number') &&
    typeof commentaire.texte === 'string' &&
    typeof commentaire.creeLe === 'string'
  );
}

export function normaliserCommentaire(valeur: unknown, id: string): Commentaire | null {
  if (typeof valeur !== 'object' || valeur === null) return null;
  const source = valeur as Record<string, unknown>;
  const candidat: Commentaire = {
    id,
    auteurId: typeof source.auteurId === 'string' ? source.auteurId : 'inconnu',
    auteurNom: typeof source.auteurNom === 'string' ? source.auteurNom : 'Cinéphile',
    auteurAvatar: typeof source.auteurAvatar === 'string' ? source.auteurAvatar : '🎬',
    auteurPhoto: estPhotoProfil(source.auteurPhoto) ? source.auteurPhoto : null,
    note: typeof source.note === 'number' ? source.note : null,
    texte: typeof source.texte === 'string' ? source.texte : '',
    creeLe: typeof source.creeLe === 'string' ? source.creeLe : new Date().toISOString(),
  };

  return estCommentaire(candidat) ? candidat : null;
}
