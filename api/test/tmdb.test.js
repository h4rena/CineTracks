import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ErreurTmdb, creerTmdb, normaliserDetail, normaliserPage } from '../src/tmdb.js';

const filmBrut = {
  id: 42,
  title: 'Un film',
  overview: 'Résumé',
  poster_path: '/affiche.jpg',
  backdrop_path: null,
  release_date: '2024-05-01',
  vote_average: 7.5,
  vote_count: 120,
  genre_ids: [12, 'drame', 18],
};

describe('normalisation TMDB', () => {
  it('normalise une page de films en ignorant les valeurs invalides', () => {
    const page = normaliserPage({
      page: 2,
      results: [filmBrut],
      total_pages: 5,
      total_results: 100,
    });

    assert.equal(page.page, 2);
    assert.equal(page.results.length, 1);
    assert.deepEqual(page.results[0].genre_ids, [12, 18]);
    assert.equal(page.results[0].backdrop_path, null);
    assert.equal(page.total_results, 100);
  });

  it('normalise le détail d’un film', () => {
    const detail = normaliserDetail({
      ...filmBrut,
      tagline: 'La phrase',
      genres: [{ id: 18, name: 'Drame' }],
      runtime: 125,
    });

    assert.equal(detail.tagline, 'La phrase');
    assert.deepEqual(detail.genres, [{ id: 18, name: 'Drame' }]);
    assert.equal(detail.runtime, 125);
    assert.equal(detail.genre_ids, undefined);
  });

  it('rejette une réponse TMDB inattendue', () => {
    assert.throws(() => normaliserPage(null), (erreur) => {
      assert.ok(erreur instanceof ErreurTmdb);
      assert.equal(erreur.statut, 502);
      return true;
    });
  });
});

describe('client TMDB', () => {
  it('signale une clé manquante sans appeler le réseau', async () => {
    let appele = false;
    const tmdb = creerTmdb({
      apiKey: '',
      fetchImpl: async () => {
        appele = true;
        return new Response('{}');
      },
    });

    await assert.rejects(() => tmdb.getPopulaires(), (erreur) => {
      assert.ok(erreur instanceof ErreurTmdb);
      assert.equal(erreur.statut, 503);
      assert.match(erreur.message, /TMDB_API_KEY/);
      return true;
    });
    assert.equal(appele, false);
  });

  it('construit la requête TMDB et normalise la réponse', async () => {
    let urlAppelee;
    const tmdb = creerTmdb({
      apiKey: 'cle-secrete',
      language: 'fr-FR',
      fetchImpl: async (url) => {
        urlAppelee = url;
        return new Response(JSON.stringify({ page: 1, results: [filmBrut], total_pages: 1, total_results: 1 }), {
          headers: { 'content-type': 'application/json' },
        });
      },
    });

    const page = await tmdb.rechercher('  alien  ', 3);

    assert.equal(page.results[0].title, 'Un film');
    assert.equal(urlAppelee.searchParams.get('api_key'), 'cle-secrete');
    assert.equal(urlAppelee.searchParams.get('language'), 'fr-FR');
    assert.equal(urlAppelee.searchParams.get('query'), 'alien');
    assert.equal(urlAppelee.searchParams.get('page'), '3');
  });

  it('convertit une erreur 401 TMDB en erreur 502 lisible', async () => {
    const tmdb = creerTmdb({
      apiKey: 'cle-invalide',
      fetchImpl: async () => new Response('Unauthorized', { status: 401 }),
    });

    await assert.rejects(() => tmdb.getPopulaires(), (erreur) => {
      assert.ok(erreur instanceof ErreurTmdb);
      assert.equal(erreur.statut, 502);
      assert.match(erreur.message, /Clé TMDB invalide/);
      return true;
    });
  });
});
