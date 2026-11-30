import { creerApp } from './app.js';
import { creerTmdb } from './tmdb.js';

function lireEntier(valeur, defaut) {
  const nombre = Number.parseInt(valeur ?? '', 10);
  return Number.isInteger(nombre) && nombre > 0 ? nombre : defaut;
}

const port = lireEntier(process.env.PORT, 3000);

const tmdb = creerTmdb({
  apiKey: process.env.TMDB_API_KEY,
  language: process.env.TMDB_LANGUAGE || 'fr-FR',
  timeoutMs: lireEntier(process.env.TMDB_TIMEOUT_MS, 10000),
});

const app = creerApp({
  tmdb,
  corsOrigin: process.env.CORS_ORIGIN,
});

const serveur = app.listen(port, () => {
  console.log(`CineTracks API démarrée sur http://localhost:${port}`);
  console.log(`Santé : http://localhost:${port}/api/health`);

  if (!tmdb.configured) {
    console.warn(
      '⚠️  TMDB_API_KEY manquante : copie api/.env.example vers api/.env et renseigne la clé.',
    );
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    serveur.close(() => process.exit(0));
  });
}
