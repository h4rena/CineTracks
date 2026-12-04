export const AVATARS_PROFIL = ['🎬', '🍿', '🌙', '🚀', '🦊', '🐼', '🎭', '🎥', '⭐', '🔥'];

export const GENRES_PREFERES = [
  'Action',
  'Animation',
  'Comédie',
  'Documentaire',
  'Drame',
  'Fantastique',
  'Horreur',
  'Romance',
  'Science-fiction',
  'Thriller',
];

export interface Profil {
  uid: string;
  pseudo: string;
  bio: string;
  avatar: string;
  avatarPhoto: string | null;
  genrePrefere: string;
  misAJourLe: string;
}

export function estPhotoProfil(valeur: unknown): valeur is string {
  return typeof valeur === 'string' && valeur.startsWith('data:image/') && valeur.length <= 500_000;
}

export function profilParDefaut(uid: string, email?: string | null, anonyme = false): Profil {
  const base = email
    ?.split('@')[0]
    ?.replace(/[._-]+/g, ' ')
    .trim();
  const pseudo = anonyme ? 'Invité' : base ? base.charAt(0).toUpperCase() + base.slice(1) : 'Cinéphile';

  return {
    uid,
    pseudo,
    bio: anonyme
      ? 'Profil anonyme — connectez-vous pour personnaliser votre profil et rejoindre la communauté.'
      : 'Je note les films que je regarde et je garde un œil sur les prochaines sorties.',
    avatar: anonyme ? '👤' : '🎬',
    avatarPhoto: null,
    genrePrefere: anonyme ? '' : 'Science-fiction',
    misAJourLe: new Date().toISOString(),
  };
}

export function estProfil(valeur: unknown): valeur is Profil {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const profil = valeur as Record<string, unknown>;
  return (
    typeof profil.uid === 'string' &&
    typeof profil.pseudo === 'string' &&
    typeof profil.bio === 'string' &&
    typeof profil.avatar === 'string' &&
    (profil.avatarPhoto === undefined || profil.avatarPhoto === null || typeof profil.avatarPhoto === 'string') &&
    typeof profil.genrePrefere === 'string' &&
    typeof profil.misAJourLe === 'string'
  );
}

export function normaliserProfil(valeur: unknown, uid: string): Profil | null {
  if (typeof valeur !== 'object' || valeur === null) return null;
  const source = valeur as Record<string, unknown>;
  const candidat: Profil = {
    uid,
    pseudo: typeof source.pseudo === 'string' && source.pseudo.trim() ? source.pseudo.trim() : 'Cinéphile',
    bio: typeof source.bio === 'string' ? source.bio : '',
    avatar: typeof source.avatar === 'string' && source.avatar ? source.avatar : '🎬',
    avatarPhoto: estPhotoProfil(source.avatarPhoto) ? source.avatarPhoto : null,
    genrePrefere: typeof source.genrePrefere === 'string' ? source.genrePrefere : '',
    misAJourLe: typeof source.misAJourLe === 'string' ? source.misAJourLe : new Date().toISOString(),
  };

  return estProfil(candidat) ? candidat : null;
}

export function initialeProfil(profil: Profil | null, email?: string | null): string {
  const source = profil?.pseudo || email || 'C';
  return source.trim().charAt(0).toUpperCase() || 'C';
}
