import { addDoc, collection, deleteDoc, doc, onSnapshot } from 'firebase/firestore';

import { db } from '@/services/firebase';
import { normaliserCommentaire } from '@/types/commentaire';
import type { Commentaire } from '@/types/commentaire';

export type Desabonnement = () => void;

function exigerDb() {
  if (!db) throw new Error('Firestore n’est pas configuré.');
  return db;
}

function collectionCommentaires(mediaCle: string) {
  return collection(exigerDb(), 'media', mediaCle, 'commentaires');
}

export function ecouterCommentaires(
  mediaCle: string,
  onCommentaires: (commentaires: Commentaire[]) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  return onSnapshot(
    collectionCommentaires(mediaCle),
    (instantane) => {
      const commentaires = instantane.docs
        .map((document) => normaliserCommentaire(document.data(), document.id))
        .filter((commentaire): commentaire is Commentaire => commentaire !== null)
        .sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe));
      onCommentaires(commentaires);
    },
    (error) => onErreur?.(error),
  );
}

export async function ajouterCommentaire(mediaCle: string, commentaire: Omit<Commentaire, 'id'>): Promise<void> {
  await addDoc(collectionCommentaires(mediaCle), commentaire);
}

export async function supprimerCommentaire(mediaCle: string, id: string): Promise<void> {
  await deleteDoc(doc(exigerDb(), 'media', mediaCle, 'commentaires', id));
}
