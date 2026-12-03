import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';

import { db } from '@/services/firebase';
import { normaliserProfil } from '@/types/profil';
import type { Profil } from '@/types/profil';
import { normaliserPublication } from '@/types/publication';
import type { Publication } from '@/types/publication';

export type Desabonnement = () => void;

function exigerDb() {
  if (!db) throw new Error('Firestore n’est pas configuré.');
  return db;
}

function identifiantRelation(uid: string, cible: string): string {
  return `${uid}_${cible}`;
}

export function ecouterPublications(
  onPublications: (publications: Publication[]) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  const requete = query(collection(exigerDb(), 'publications'), orderBy('creeLe', 'desc'), limit(60));
  return onSnapshot(
    requete,
    (instantane) => {
      const publications = instantane.docs
        .map((document) => normaliserPublication(document.data(), document.id))
        .filter((publication): publication is Publication => publication !== null);
      onPublications(publications);
    },
    (error) => onErreur?.(error),
  );
}

export async function publierPublication(publication: Omit<Publication, 'id'>): Promise<void> {
  await addDoc(collection(exigerDb(), 'publications'), publication);
}

export async function supprimerPublication(id: string): Promise<void> {
  await deleteDoc(doc(exigerDb(), 'publications', id));
}

export function ecouterAbonnements(
  uid: string,
  onAbonnements: (uids: string[]) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  const requete = query(collection(exigerDb(), 'relations'), where('de', '==', uid));
  return onSnapshot(
    requete,
    (instantane) => {
      onAbonnements(instantane.docs.map((document) => String(document.data().vers ?? '')).filter(Boolean));
    },
    (error) => onErreur?.(error),
  );
}

export async function suivreUtilisateur(uid: string, cible: string): Promise<void> {
  if (uid === cible) throw new Error('Vous ne pouvez pas vous suivre vous-même.');
  await setDoc(doc(exigerDb(), 'relations', identifiantRelation(uid, cible)), {
    de: uid,
    vers: cible,
    creeLe: new Date().toISOString(),
  });
}

export async function nePlusSuivre(uid: string, cible: string): Promise<void> {
  await deleteDoc(doc(exigerDb(), 'relations', identifiantRelation(uid, cible)));
}

export async function chargerProfils(): Promise<Profil[]> {
  const instantane = await getDocs(query(collection(exigerDb(), 'profils'), limit(80)));
  return instantane.docs
    .map((document) => normaliserProfil(document.data(), document.id))
    .filter((profil): profil is Profil => profil !== null);
}
