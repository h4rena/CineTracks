import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

const NOM_DB = 'cinetracks_cache';
const TABLE_REPONSES = 'reponses_api';

let sqlite: SQLiteConnection | null = null;
let db: SQLiteDBConnection | null = null;
let initPromise: Promise<SQLiteDBConnection | null> | null = null;
let webStoreInitialise = false;

async function initialiserWebStore(): Promise<void> {
  if (webStoreInitialise || Capacitor.getPlatform() !== 'web') return;

  try {
    await customElements.whenDefined('jeep-sqlite');
    let jeep = document.querySelector('jeep-sqlite');
    if (!jeep) {
      jeep = document.createElement('jeep-sqlite');
      document.body.appendChild(jeep);
    }
    await CapacitorSQLite.initWebStore();
    webStoreInitialise = true;
  } catch (error) {
    console.warn('SQLite web store indisponible, cache hors ligne désactivé sur web.', error);
  }
}

async function getDb(): Promise<SQLiteDBConnection | null> {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      sqlite = new SQLiteConnection(CapacitorSQLite);

      if (Capacitor.getPlatform() === 'web') {
        await initialiserWebStore();
        if (!webStoreInitialise) return null;
      }

      const coherence = await sqlite.checkConnectionsConsistency();
      const estConnecte = (await sqlite.isConnection(NOM_DB, false)).result;

      if (coherence.result && estConnecte) {
        db = await sqlite.retrieveConnection(NOM_DB, false);
      } else {
        db = await sqlite.createConnection(NOM_DB, false, 'no-encryption', 1, false);
      }

      await db.open();
      await db.execute(`
        CREATE TABLE IF NOT EXISTS ${TABLE_REPONSES} (
          cle TEXT PRIMARY KEY NOT NULL,
          donnees TEXT NOT NULL,
          mis_en_cache_le TEXT NOT NULL
        );
      `);

      if (Capacitor.getPlatform() === 'web') {
        await CapacitorSQLite.saveToStore({ database: NOM_DB });
      }

      return db;
    } catch (error) {
      console.warn('Initialisation SQLite impossible, cache hors ligne désactivé.', error);
      db = null;
      return null;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

export async function lireCache<T>(cle: string): Promise<T | null> {
  const connexion = await getDb();
  if (!connexion) return null;

  try {
    const resultat = await connexion.query(
      `SELECT donnees FROM ${TABLE_REPONSES} WHERE cle = ? LIMIT 1;`,
      [cle],
    );
    const valeur = resultat.values?.[0]?.donnees;
    if (typeof valeur !== 'string') return null;
    return JSON.parse(valeur) as T;
  } catch (error) {
    console.warn('Lecture cache SQLite impossible', error);
    return null;
  }
}

export async function ecrireCache<T>(cle: string, donnees: T): Promise<void> {
  const connexion = await getDb();
  if (!connexion) return;

  try {
    await connexion.run(
      `INSERT OR REPLACE INTO ${TABLE_REPONSES} (cle, donnees, mis_en_cache_le) VALUES (?, ?, ?);`,
      [cle, JSON.stringify(donnees), new Date().toISOString()],
    );

    if (Capacitor.getPlatform() === 'web') {
      await CapacitorSQLite.saveToStore({ database: NOM_DB });
    }
  } catch (error) {
    console.warn('Écriture cache SQLite impossible', error);
  }
}
