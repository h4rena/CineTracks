export type StatutFilm = 'a_voir' | 'vu';

export interface EntreeBibliotheque {
  id: number;
  titre: string;
  affiche: string | null;
  note: number | null;
  favori: boolean;
  statut: StatutFilm;
  ajouteLe: string;
  misAJourLe?: string;
}

export function estEntreeBibliotheque(valeur: unknown): valeur is EntreeBibliotheque {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const entree = valeur as Record<string, unknown>;
  return (
    typeof entree.id === 'number' &&
    Number.isFinite(entree.id) &&
    typeof entree.titre === 'string' &&
    (entree.affiche === null || typeof entree.affiche === 'string') &&
    (entree.note === null || typeof entree.note === 'number') &&
    typeof entree.favori === 'boolean' &&
    (entree.statut === 'a_voir' || entree.statut === 'vu') &&
    typeof entree.ajouteLe === 'string' &&
    (entree.misAJourLe === undefined || typeof entree.misAJourLe === 'string')
  );
}

/**
 * Convertit un document Firestore en entrée de bibliothèque.
 * Le champ `id` peut venir du document lui-même ou de son identifiant.
 */
export function normaliserEntree(valeur: unknown, idDocument?: string): EntreeBibliotheque | null {
  if (typeof valeur !== 'object' || valeur === null) return null;

  const source = valeur as Record<string, unknown>;
  const id = typeof source.id === 'number' ? source.id : Number(idDocument);
  const candidate = {
    id,
    titre: source.titre,
    affiche: source.affiche ?? null,
    note: source.note ?? null,
    favori: source.favori ?? false,
    statut: source.statut,
    ajouteLe: typeof source.ajouteLe === 'string' ? source.ajouteLe : new Date().toISOString(),
    misAJourLe: typeof source.misAJourLe === 'string' ? source.misAJourLe : undefined,
  };

  return estEntreeBibliotheque(candidate) ? candidate : null;
}
