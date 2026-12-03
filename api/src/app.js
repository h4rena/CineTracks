import cors from 'cors';
import express from 'express';

import { ErreurTmdb } from './tmdb.js';

function erreurHttp(message, statut) {
  const erreur = new Error(message);
  erreur.statut = statut;
  return erreur;
}

function lirePage(valeur) {
  if (valeur === undefined) return 1;

  const page = Number(valeur);
  if (!Number.isInteger(page) || page < 1) {
    throw erreurHttp('Le paramètre « page » doit être un entier supérieur ou égal à 1.', 400);
  }

  return page;
}

function lireId(valeur) {
  const id = Number(valeur);
  if (!Number.isInteger(id) || id <= 0) {
    throw erreurHttp('Identifiant de film invalide.', 400);
  }

  return id;
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function construireOrigines(corsOrigin) {
  const valeur = String(corsOrigin ?? '*').trim();
  if (!valeur || valeur === '*') return '*';

  return valeur
    .split(',')
    .map((origine) => origine.trim())
    .filter(Boolean);
}

/**
 * Construit l'application Express à partir d'un client TMDB.
 * Le client est injecté pour pouvoir le remplacer dans les tests.
 */
export function creerApp({ tmdb, corsOrigin = '*' } = {}) {
  if (!tmdb) {
    throw new Error('Un client TMDB est requis pour créer l’API.');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: construireOrigines(corsOrigin) }));
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'cinetracks-api',
      tmdbConfigured: Boolean(tmdb.configured),
    });
  });

  app.get(
    '/api/movies/popular',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getPopulaires(lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/movies/trending',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getTendances(lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/movies/upcoming',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getFilmsAVenir(lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/tv/upcoming',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getSeriesAVenir(lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/search',
    asyncHandler(async (req, res) => {
      const recherche = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!recherche) {
        throw erreurHttp('Le paramètre « q » est requis pour rechercher un film ou une série.', 400);
      }

      res.json(await tmdb.rechercherMulti(recherche, lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/movies/search',
    asyncHandler(async (req, res) => {
      const recherche = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!recherche) {
        throw erreurHttp('Le paramètre « q » est requis pour rechercher un film.', 400);
      }

      res.json(await tmdb.rechercher(recherche, lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/tv/:id',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getDetailSerie(lireId(req.params.id)));
    }),
  );

  app.get(
    '/api/tv/:id/similar',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getSimilairesSerie(lireId(req.params.id), lirePage(req.query.page)));
    }),
  );

  app.get(
    '/api/movies/:id',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getDetail(lireId(req.params.id)));
    }),
  );

  app.get(
    '/api/movies/:id/similar',
    asyncHandler(async (req, res) => {
      res.json(await tmdb.getSimilaires(lireId(req.params.id), lirePage(req.query.page)));
    }),
  );

  app.use((req, res) => {
    res.status(404).json({ message: 'Route inconnue.' });
  });

  // eslint-disable-next-line no-unused-vars -- Express identifie le gestionnaire d'erreurs à ses 4 arguments.
  app.use((erreur, req, res, next) => {
    if (res.headersSent) return next(erreur);

    const statut = Number.isInteger(erreur?.statut) ? erreur.statut : 500;
    const message =
      erreur instanceof ErreurTmdb || statut < 500
        ? erreur.message
        : 'Erreur interne du serveur.';

    if (statut >= 500) {
      console.error('[api]', erreur instanceof ErreurTmdb ? erreur.message : erreur);
    }

    res.status(statut).json({ message });
  });

  return app;
}
