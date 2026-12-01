import type { User, UserCredential } from 'firebase/auth';
import { onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { auth, db } from '@/services/firebase';

const utilisateur: Ref<User | null> = ref(null);
const chargement: Ref<boolean> = ref(true);
let desabonnement: (() => void) | null = null;

/** À appeler une seule fois au démarrage de l'application. */
export function initialiserFirebase(): void {
  if (desabonnement) return;

  desabonnement = onAuthStateChanged(auth, (nouvelUtilisateur) => {
    utilisateur.value = nouvelUtilisateur;
    chargement.value = false;
  });
}

interface FirebaseComposable {
  db: typeof db;
  utilisateur: ComputedRef<User | null>;
  estConnecte: ComputedRef<boolean>;
  chargement: ComputedRef<boolean>;
  connecterAnonymement: () => Promise<UserCredential>;
  connecter: (email: string, motDePasse: string) => Promise<UserCredential>;
  deconnecter: () => Promise<void>;
}

export function useFirebase(): FirebaseComposable {
  return {
    db,
    utilisateur: computed(() => utilisateur.value),
    estConnecte: computed(() => utilisateur.value !== null),
    chargement: computed(() => chargement.value),
    connecterAnonymement: () => signInAnonymously(auth),
    connecter: (email, motDePasse) => signInWithEmailAndPassword(auth, email, motDePasse),
    deconnecter: () => signOut(auth),
  };
}
