import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';

import { db } from '@/services/firebase';
import { normaliserSuivi } from '@/types/suivi';
import type { SuiviMedia } from '@/types/suivi';

export type Desabonnement = () => void;

function exigerDb() {
  if (!db) throw new Error('Firestore n’est pas configuré.');
  return db;
}

function collectionSuivis(uid: string) {
  return collection(exigerDb(), 'users', uid, 'suivis');
}

function documentSuivi(uid: string, cle: string) {
  return doc(exigerDb(), 'users', uid, 'suivis', cle);
}

function donneesSuivi(suivi: SuiviMedia) {
  return {
    cle: suivi.cle,
    mediaType: suivi.mediaType,
    id: suivi.id,
    titre: suivi.titre,
    affiche: suivi.affiche,
    dateSortie: suivi.dateSortie,
    suiviLe: suivi.suiviLe,
  };
}

export function ecouterSuivis(
  uid: string,
  onSuivis: (suivis: SuiviMedia[]) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  return onSnapshot(
    collectionSuivis(uid),
    (instantane) => {
      const suivis = instantane.docs
        .map((document) => normaliserSuivi(document.data(), document.id))
        .filter((suivi): suivi is SuiviMedia => suivi !== null);
      onSuivis(suivis);
    },
    (error) => onErreur?.(error),
  );
}

export async function enregistrerSuivi(uid: string, suivi: SuiviMedia): Promise<void> {
  await setDoc(documentSuivi(uid, suivi.cle), donneesSuivi(suivi), { merge: true });
}

export async function supprimerSuivi(uid: string, cle: string): Promise<void> {
  await deleteDoc(documentSuivi(uid, cle));
}
