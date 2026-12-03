import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ErreurTmdb, creerTmdb, normaliserDetail, normaliserDetailSerie, normaliserPage, normaliserRecherche } from '../src/tmdb.js';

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

  it('normalise une série et son détail', () => {
    const page = normaliserPage(
      {
        page: 1,
        results: [
          {
            id: 1399,
            name: 'Une série',
            first_air_date: '2025-09-01',
            overview: 'Résumé',
            vote_average: 8.2,
            vote_count: 300,
            genre_ids: [18],
          },
        ],
        total_pages: 1,
        total_results: 1,
      },
      'serie',
    );

    assert.equal(page.results[0].media_type, 'serie');
    assert.equal(page.results[0].title, 'Une série');
    assert.equal(page.results[0].release_date, '2025-09-01');

    const detail = normaliserDetailSerie({
      id: 1399,
      name: 'Une série',
      first_air_date: '2025-09-01',
      tagline: 'La phrase',
      genres: [{ id: 18, name: 'Drame' }],
      episode_run_time: [52],
      number_of_seasons: 2,
      number_of_episodes: 16,
    });

    assert.equal(detail.media_type, 'serie');
    assert.equal(detail.runtime, 52);
    assert.equal(detail.saisons, 2);
    assert.equal(detail.episodes, 16);
  });

  it('filtre la recherche multi aux films et séries', () => {
    const page = normaliserRecherche({
      page: 1,
      results: [
        { id: 1, media_type: 'movie', title: 'Un film', release_date: '2024-01-01' },
        { id: 2, media_type: 'tv', name: 'Une série', first_air_date: '2024-02-01' },
        { id: 3, media_type: 'person', name: 'Une personne' },
      ],
      total_pages: 1,
      total_results: 3,
    });

    assert.equal(page.results.length, 2);
    assert.deepEqual(
      page.results.map((media) => media.media_type),
      ['film', 'serie'],
    );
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

  it('interroge discover pour les sorties à venir des films et des séries', async () => {
    const urls = [];
    const tmdb = creerTmdb({
      apiKey: 'cle-secrete',
      fetchImpl: async (url) => {
        urls.push(url);
        return new Response(JSON.stringify({ page: 1, results: [filmBrut], total_pages: 1, total_results: 1 }), {
          headers: { 'content-type': 'application/json' },
        });
      },
    });

    const aujourdHui = new Date().toISOString().slice(0, 10);

    await tmdb.getFilmsAVenir(2);
    await tmdb.getSeriesAVenir(3);

    assert.equal(urls[0].pathname.endsWith('/discover/movie'), true);
    assert.equal(urls[0].searchParams.get('primary_release_date.gte'), aujourdHui);
    assert.equal(urls[0].searchParams.get('page'), '2');
    assert.equal(urls[1].pathname.endsWith('/discover/tv'), true);
    assert.equal(urls[1].searchParams.get('first_air_date.gte'), aujourdHui);
    assert.equal(urls[1].searchParams.get('page'), '3');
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
