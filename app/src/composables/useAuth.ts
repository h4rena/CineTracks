import { Capacitor } from '@capacitor/core';
import { FirebaseError } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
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
export const estAnonyme = computed(() => utilisateur.value?.isAnonymous ?? false);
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
      case 'auth/account-exists-with-different-credential':
        return 'Un compte existe déjà avec cette adresse e-mail via une autre méthode de connexion.';
      case 'auth/popup-closed-by-user':
        return 'La fenêtre Google a été fermée avant la fin de la connexion.';
      case 'auth/cancelled-popup-request':
        return 'La connexion Google a été annulée.';
      case 'auth/popup-blocked':
        return 'La fenêtre Google a été bloquée. Autorisez les pop-ups de ce site puis réessayez.';
      case 'auth/unauthorized-domain':
        return 'Ce domaine n’est pas autorisé dans Firebase Authentication > Domaines autorisés.';
      case 'auth/operation-not-supported-in-this-environment':
        return 'La connexion Google n’est pas disponible dans cet environnement. Utilisez e-mail / mot de passe.';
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

  const message = error instanceof Error ? error.message : String(error ?? '');
  const texte = message.toLowerCase();
  const code = error instanceof FirebaseError ? error.code : '';

  if (texte.includes('cancel') || texte.includes('annul') || texte.includes('12501') || texte.includes('sign_in_canceled')) {
    return 'La connexion Google a été annulée.';
  }
  if (texte.includes('developer_error') || texte.includes('10:') || code === 'auth/invalid-credential') {
    return 'Connexion Google Android invalide. Vérifie google-services.json, les SHA-1/SHA-256 dans Firebase, et que Google est activé dans Authentication.';
  }
  if (texte.includes('no credential') || texte.includes('no credentials')) {
    return 'Aucun compte Google disponible sur cet appareil. Ajoute un compte Google puis réessaie.';
  }

  if (code) return `Erreur d’authentification (${code}). Réessaie.`;
  if (message) return message;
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

export async function connexionAnonyme(): Promise<void> {
  const instance = exigerAuth();
  await executer(() => signInAnonymously(instance));
}

export async function connexionAvecGoogle(): Promise<void> {
  const instance = exigerAuth();
  await executer(async () => {
    if (Capacitor.isNativePlatform()) {
      const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
      const resultat = await FirebaseAuthentication.signInWithGoogle();
      const idToken = resultat.credential?.idToken;
      const accessToken = resultat.credential?.accessToken;
      if (!idToken && !accessToken) {
        throw new Error("La connexion Google n'a pas renvoyé d'identifiant valide.");
      }
      const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
      await signInWithCredential(instance, credential);
      return;
    }

    const fournisseur = new GoogleAuthProvider();
    fournisseur.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(instance, fournisseur);
  });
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
  estAnonyme: ComputedRef<boolean>;
  estInitialise: DeepReadonly<Ref<boolean>>;
  chargement: DeepReadonly<Ref<boolean>>;
  uid: ComputedRef<string | null>;
  email: ComputedRef<string | null>;
  estConfigure: boolean;
  connexion: typeof connexion;
  inscription: typeof inscription;
  connexionAvecGoogle: typeof connexionAvecGoogle;
  connexionAnonyme: typeof connexionAnonyme;
  deconnexion: typeof deconnexion;
  reinitialiserMotDePasse: typeof reinitialiserMotDePasse;
}

export function useAuth(): AuthComposable {
  return {
    utilisateur: readonly(utilisateur),
    estConnecte,
    estAnonyme,
    estInitialise: readonly(estInitialise),
    chargement: readonly(chargement),
    uid,
    email,
    estConfigure: estFirebaseConfigure,
    connexion,
    inscription,
    connexionAvecGoogle,
    connexionAnonyme,
    deconnexion,
    reinitialiserMotDePasse,
  };
}
