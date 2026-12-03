import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { creerApp } from '../src/app.js';

const page = {
  page: 1,
  results: [{ id: 1, title: 'Film test' }],
  total_pages: 1,
  total_results: 1,
};

const tmdbFactice = {
  configured: true,
  appels: [],
  async getPopulaires(pageDemandee) {
    this.appels.push(['populaires', pageDemandee]);
    return page;
  },
  async getTendances(pageDemandee) {
    this.appels.push(['tendances', pageDemandee]);
    return page;
  },
  async getFilmsAVenir(pageDemandee) {
    this.appels.push(['films-a-venir', pageDemandee]);
    return page;
  },
  async getSeriesAVenir(pageDemandee) {
    this.appels.push(['series-a-venir', pageDemandee]);
    return page;
  },
  async rechercher(texte, pageDemandee) {
    this.appels.push(['recherche', texte, pageDemandee]);
    return page;
  },
  async rechercherMulti(texte, pageDemandee) {
    this.appels.push(['recherche-multi', texte, pageDemandee]);
    return page;
  },
  async getDetail(id) {
    this.appels.push(['detail', id]);
    return { ...page.results[0], tagline: '', genres: [], runtime: null };
  },
  async getDetailSerie(id) {
    this.appels.push(['detail-serie', id]);
    return { ...page.results[0], tagline: '', genres: [], runtime: null, saisons: 2, episodes: 16 };
  },
  async getSimilaires(id, pageDemandee) {
    this.appels.push(['similaires', id, pageDemandee]);
    return page;
  },
  async getSimilairesSerie(id, pageDemandee) {
    this.appels.push(['similaires-serie', id, pageDemandee]);
    return page;
  },
};

describe('API HTTP', () => {
  let serveur;
  let base;

  before(async () => {
    const app = creerApp({ tmdb: tmdbFactice });
    await new Promise((resolve) => {
      serveur = app.listen(0, '127.0.0.1', resolve);
    });
    base = `http://127.0.0.1:${serveur.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => serveur.close(resolve));
  });

  it('expose un état de santé', async () => {
    const reponse = await fetch(`${base}/api/health`);
    const corps = await reponse.json();

    assert.equal(reponse.status, 200);
    assert.equal(corps.status, 'ok');
    assert.equal(corps.tmdbConfigured, true);
  });

  it('transmet la page aux films populaires', async () => {
    const reponse = await fetch(`${base}/api/movies/popular?page=2`);
    const corps = await reponse.json();

    assert.equal(reponse.status, 200);
    assert.equal(corps.results[0].title, 'Film test');
    assert.deepEqual(tmdbFactice.appels.at(-1), ['populaires', 2]);
  });

  it('recherche avec le paramètre q', async () => {
    const reponse = await fetch(`${base}/api/movies/search?q=alien&page=2`);

    assert.equal(reponse.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['recherche', 'alien', 2]);
  });

  it('recherche films et séries via la route multi', async () => {
    const reponse = await fetch(`${base}/api/search?q=dune&page=3`);

    assert.equal(reponse.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['recherche-multi', 'dune', 3]);
  });

  it('expose les sorties à venir des films et des séries', async () => {
    const films = await fetch(`${base}/api/movies/upcoming?page=2`);
    assert.equal(films.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['films-a-venir', 2]);

    const series = await fetch(`${base}/api/tv/upcoming`);
    assert.equal(series.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['series-a-venir', 1]);
  });

  it('expose le détail et les similaires d’une série', async () => {
    const detail = await fetch(`${base}/api/tv/1399`);
    assert.equal(detail.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['detail-serie', 1399]);

    const similaires = await fetch(`${base}/api/tv/1399/similar?page=2`);
    assert.equal(similaires.status, 200);
    assert.deepEqual(tmdbFactice.appels.at(-1), ['similaires-serie', 1399, 2]);
  });

  it('refuse une recherche vide', async () => {
    const reponse = await fetch(`${base}/api/movies/search`);
    const corps = await reponse.json();

    assert.equal(reponse.status, 400);
    assert.match(corps.message, /« q »/);
  });

  it('refuse une page invalide', async () => {
    const reponse = await fetch(`${base}/api/movies/popular?page=0`);
    const corps = await reponse.json();

    assert.equal(reponse.status, 400);
    assert.match(corps.message, /page/);
  });

  it('refuse un identifiant invalide', async () => {
    const reponse = await fetch(`${base}/api/movies/abc`);

    assert.equal(reponse.status, 400);
  });

  it('renvoie 404 pour une route inconnue', async () => {
    const reponse = await fetch(`${base}/api/inconnue`);
    const corps = await reponse.json();

    assert.equal(reponse.status, 404);
    assert.equal(corps.message, 'Route inconnue.');
  });

  it('ajoute les en-têtes CORS', async () => {
    const reponse = await fetch(`${base}/api/health`);

    assert.equal(reponse.headers.get('access-control-allow-origin'), '*');
  });
});
