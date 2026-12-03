import { describe, expect, test } from 'vitest';

import { estEntreeBibliotheque, normaliserEntree } from '@/types/bibliotheque';

describe('bibliotheque', () => {
  test('normalise un document Firestore en entrée valide', () => {
    const entree = normaliserEntree(
      {
        titre: 'Alien',
        affiche: '/affiche.jpg',
        note: 4,
        favori: true,
        statut: 'vu',
        ajouteLe: '2026-01-01T00:00:00.000Z',
        misAJourLe: '2026-01-02T00:00:00.000Z',
      },
      '348',
    );

    expect(entree).toEqual({
      id: 348,
      titre: 'Alien',
      affiche: '/affiche.jpg',
      note: 4,
      favori: true,
      statut: 'vu',
      ajouteLe: '2026-01-01T00:00:00.000Z',
      misAJourLe: '2026-01-02T00:00:00.000Z',
    });
  });

  test('utilise des valeurs par défaut pour les champs optionnels', () => {
    const entree = normaliserEntree({ titre: 'Dune', statut: 'a_voir' }, '438631');

    expect(entree).toMatchObject({
      id: 438631,
      titre: 'Dune',
      affiche: null,
      note: null,
      favori: false,
      statut: 'a_voir',
    });
  });

  test('rejette un document incomplet ou invalide', () => {
    expect(normaliserEntree({ titre: 'Sans identifiant', statut: 'vu' })).toBeNull();
    expect(normaliserEntree({ titre: 42, statut: 'vu' }, '1')).toBeNull();
    expect(normaliserEntree({ titre: 'Statut inconnu', statut: 'autre' }, '1')).toBeNull();
    expect(estEntreeBibliotheque(null)).toBe(false);
  });
});
