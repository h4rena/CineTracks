import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { computed, readonly, ref } from 'vue';
import type { ComputedRef, DeepReadonly, Ref } from 'vue';

import { auth, estFirebaseConfigure } from '@/services/firebase';

const utilisateur = ref<User | null>(null);
const estInitialise = ref(!estFirebaseConfigure);
const chargement = ref(false);

let promesseInitialisation: Promise<void> | null = null;

export const estConnecte = computed(() => utilisateur.value !== null);
export const uid = computed(() => utilisateur.value?.uid ?? null);
export const email = computed(() => utilisateur.value?.email ?? null);

function exigerAuth() {
  if (!estFirebaseConfigure || !auth) {
    throw new Error(
      'Firebase n’est pas configuré. Renseignez les variables VITE_FIREBASE_* dans app/.env puis redémarrez le serveur de développement.',
    );
  }
  return auth;
}

export function messageErreurAuth(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'Adresse e-mail invalide.';
      case 'auth/missing-password':
      case 'auth/missing-email':
        return 'E-mail ou mot de passe manquant.';
      case 'auth/weak-password':
        return 'Le mot de passe doit contenir au moins 6 caractères.';
      case 'auth/email-already-in-use':
        return 'Un compte existe déjà avec cette adresse e-mail.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'E-mail ou mot de passe incorrect.';
      case 'auth/too-many-requests':
        return 'Trop de tentatives. Réessayez dans quelques instants.';
      case 'auth/network-request-failed':
        return 'Connexion impossible. Vérifiez votre réseau.';
      case 'auth/operation-not-allowed':
        return 'La connexion e-mail / mot de passe n’est pas activée dans la console Firebase.';
      case 'auth/user-disabled':
        return 'Ce compte a été désactivé.';
      default:
        return 'Une erreur d’authentification est survenue. Réessayez.';
    }
  }

  if (error instanceof Error && error.message) return error.message;
  return 'Une erreur est survenue. Réessayez.';
}

async function executer(action: () => Promise<unknown>): Promise<void> {
  chargement.value = true;
  try {
    await action();
  } catch (error) {
    throw new Error(messageErreurAuth(error), { cause: error });
  } finally {
    chargement.value = false;
  }
}

/**
 * Initialise l'écoute de session Firebase. Appel idempotent : la promesse est
 * partagée par le routeur et le démarrage de l'application.
 */
export function initialiserAuth(): Promise<void> {
  if (!estFirebaseConfigure || !auth) {
    estInitialise.value = true;
    return Promise.resolve();
  }

  if (promesseInitialisation) return promesseInitialisation;

  const instance = auth;

  promesseInitialisation = new Promise((resolve) => {
    onAuthStateChanged(
      instance,
      (compte) => {
        utilisateur.value = compte;
        estInitialise.value = true;
        resolve();
      },
      (error) => {
        console.error('Erreur d’initialisation de Firebase Auth', error);
        estInitialise.value = true;
        resolve();
      },
    );
  });

  return promesseInitialisation;
}

export async function connexion(emailSaisi: string, motDePasse: string): Promise<void> {
  const instance = exigerAuth();
  await executer(() => signInWithEmailAndPassword(instance, emailSaisi.trim(), motDePasse));
}

export async function inscription(emailSaisi: string, motDePasse: string): Promise<void> {
  const instance = exigerAuth();
  await executer(() => createUserWithEmailAndPassword(instance, emailSaisi.trim(), motDePasse));
}

export async function deconnexion(): Promise<void> {
  const instance = exigerAuth();
  await executer(() => signOut(instance));
}

export async function reinitialiserMotDePasse(emailSaisi: string): Promise<void> {
  const instance = exigerAuth();
  await executer(() => sendPasswordResetEmail(instance, emailSaisi.trim()));
}

interface AuthComposable {
  utilisateur: DeepReadonly<Ref<User | null>>;
  estConnecte: ComputedRef<boolean>;
  estInitialise: DeepReadonly<Ref<boolean>>;
  chargement: DeepReadonly<Ref<boolean>>;
  uid: ComputedRef<string | null>;
  email: ComputedRef<string | null>;
  estConfigure: boolean;
  connexion: typeof connexion;
  inscription: typeof inscription;
  deconnexion: typeof deconnexion;
  reinitialiserMotDePasse: typeof reinitialiserMotDePasse;
}

export function useAuth(): AuthComposable {
  return {
    utilisateur: readonly(utilisateur),
    estConnecte,
    estInitialise: readonly(estInitialise),
    chargement: readonly(chargement),
    uid,
    email,
    estConfigure: estFirebaseConfigure,
    connexion,
    inscription,
    deconnexion,
    reinitialiserMotDePasse,
  };
}
