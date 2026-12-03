import { describe, expect, test } from 'vitest';

import { normaliserCommentaire } from '@/types/commentaire';
import { cheminMedia, typeDeMedia } from '@/types/movie';
import { normaliserProfil } from '@/types/profil';
import { normaliserPublication } from '@/types/publication';
import { normaliserSuivi } from '@/types/suivi';

describe('nouveaux modèles', () => {
  test('déduit le type de média et le chemin de fiche', () => {
    expect(typeDeMedia({ media_type: 'serie' })).toBe('serie');
    expect(typeDeMedia({ media_type: undefined })).toBe('film');
    expect(cheminMedia({ id: 42, media_type: 'serie' })).toBe('/serie/42');
    expect(cheminMedia({ id: 42 })).toBe('/movie/42');
  });

  test('normalise un suivi de sortie depuis un document Firestore', () => {
    const suivi = normaliserSuivi(
      {
        titre: 'Dune : troisième partie',
        affiche: '/affiche.jpg',
        dateSortie: '2027-03-01',
        suiviLe: '2026-01-01T00:00:00.000Z',
      },
      'film-123',
    );

    expect(suivi).toMatchObject({
      cle: 'film-123',
      mediaType: 'film',
      id: 123,
      titre: 'Dune : troisième partie',
    });
    expect(normaliserSuivi(null)).toBeNull();
  });

  test('normalise un profil avec des valeurs par défaut', () => {
    const profil = normaliserProfil({ pseudo: '  Alex  ' }, 'uid-1');

    expect(profil).toMatchObject({
      uid: 'uid-1',
      pseudo: 'Alex',
      avatar: '🎬',
      avatarPhoto: null,
    });

    const avecPhoto = normaliserProfil({ pseudo: 'Alex', avatarPhoto: 'data:image/jpeg;base64,photo' }, 'uid-1');
    expect(avecPhoto?.avatarPhoto).toBe('data:image/jpeg;base64,photo');

    const photoInvalide = normaliserProfil({ avatarPhoto: 'https://exemple.test/photo.jpg' }, 'uid-1');
    expect(photoInvalide?.avatarPhoto).toBeNull();

    expect(normaliserProfil(null, 'uid-1')).toBeNull();
  });

  test('normalise un commentaire et une publication', () => {
    const photo = 'data:image/jpeg;base64,photo';
    const commentaire = normaliserCommentaire(
      { auteurId: 'u1', auteurNom: 'Alex', auteurPhoto: photo, texte: 'Excellent.', note: 4 },
      'c1',
    );
    expect(commentaire).toMatchObject({ id: 'c1', texte: 'Excellent.', note: 4, auteurPhoto: photo });

    const publication = normaliserPublication(
      {
        auteurId: 'u1',
        auteurNom: 'Alex',
        auteurPhoto: photo,
        type: 'recommandation',
        mediaType: 'serie',
        mediaId: 1399,
        mediaTitre: 'Une série',
        texte: 'À voir.',
      },
      'p1',
    );
    expect(publication).toMatchObject({
      id: 'p1',
      type: 'recommandation',
      mediaType: 'serie',
      mediaTitre: 'Une série',
      auteurPhoto: photo,
    });

    expect(normaliserPublication(null, 'p1')).toBeNull();
    expect(normaliserCommentaire(null, 'c1')).toBeNull();
  });
});
