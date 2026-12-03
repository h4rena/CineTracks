import { Capacitor } from '@capacitor/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import type { FirebaseApp, FirebaseOptions } from 'firebase/app';
import { getAuth, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import type { Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';

const configuration: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/**
 * Tant que les variables VITE_FIREBASE_* ne sont pas renseignées, l'application
 * reste utilisable en mode local (bibliothèque stockée uniquement dans Preferences).
 */
export const estFirebaseConfigure = Boolean(
  configuration.apiKey &&
  configuration.authDomain &&
  configuration.projectId &&
  configuration.storageBucket &&
  configuration.messagingSenderId &&
  configuration.appId,
);

let application: FirebaseApp | null = null;
let authentification: Auth | null = null;
let baseDeDonnees: Firestore | null = null;

if (estFirebaseConfigure) {
  // Évite l'erreur « duplicate-app » lors du rechargement à chaud de Vite.
  const applicationExistante = getApps().length > 0;
  application = applicationExistante ? getApp() : initializeApp(configuration);

  authentification = applicationExistante
    ? getAuth(application)
    : Capacitor.isNativePlatform()
      ? initializeAuth(application, { persistence: indexedDBLocalPersistence })
      : getAuth(application);

  // Cache local Firestore (IndexedDB) en complément du cache Preferences.
  baseDeDonnees = applicationExistante
    ? getFirestore(application)
    : initializeFirestore(application, { localCache: persistentLocalCache() });
}

export const firebaseApp = application;
export const auth = authentification;
export const db = baseDeDonnees;
