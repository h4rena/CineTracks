import type { User, UserCredential } from 'firebase/auth';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { login, logout, register } from '@/services/authService';
import { auth, db } from '@/services/firebase';

const utilisateur: Ref<User | null> = ref(null);
const chargement: Ref<boolean> = ref(true);
let desabonnement: (() => void) | null = null;
let signalerPret: () => void = () => {};
const authentificationPrete = new Promise<void>((resolve) => {
  signalerPret = resolve;
});

/** À appeler une seule fois au démarrage de l'application. */
export function initialiserFirebase(): void {
  if (desabonnement) return;

  desabonnement = onAuthStateChanged(auth, (nouvelUtilisateur) => {
    utilisateur.value = nouvelUtilisateur;
    chargement.value = false;
    signalerPret();
  });
}

/** Attend que Firebase ait restauré (ou non) la session de l'utilisateur. */
export function attendreAuthentification(): Promise<void> {
  return authentificationPrete;
}

interface FirebaseComposable {
  db: typeof db;
  utilisateur: ComputedRef<User | null>;
  estConnecte: ComputedRef<boolean>;
  chargement: ComputedRef<boolean>;
  connecterAnonymement: () => Promise<UserCredential>;
  connecter: (email: string, motDePasse: string) => Promise<User>;
  inscrire: (email: string, motDePasse: string) => Promise<User>;
  deconnecter: () => Promise<void>;
}

export function useFirebase(): FirebaseComposable {
  return {
    db,
    utilisateur: computed(() => utilisateur.value),
    estConnecte: computed(() => utilisateur.value !== null),
    chargement: computed(() => chargement.value),
    connecterAnonymement: () => signInAnonymously(auth),
    connecter: (email, motDePasse) => login(email, motDePasse),
    inscrire: (email, motDePasse) => register(email, motDePasse),
    deconnecter: () => logout(),
  };
}
