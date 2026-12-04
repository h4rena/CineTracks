import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc, writeBatch } from 'firebase/firestore';

import { db } from '@/services/firebase';
import { normaliserEntree } from '@/types/bibliotheque';
import type { EntreeBibliotheque } from '@/types/bibliotheque';

export type Desabonnement = () => void;

function exigerDb() {
  if (!db) {
    throw new Error('Firestore n’est pas configuré.');
  }
  return db;
}

function collectionFilms(uid: string) {
  return collection(exigerDb(), 'users', uid, 'films');
}

function documentFilm(uid: string, id: number) {
  return doc(exigerDb(), 'users', uid, 'films', String(id));
}

function donneesFilm(entree: EntreeBibliotheque) {
  return {
    id: entree.id,
    titre: entree.titre,
    affiche: entree.affiche,
    note: entree.note,
    favori: entree.favori,
    statut: entree.statut,
    ajouteLe: entree.ajouteLe,
    misAJourLe: entree.misAJourLe ?? new Date().toISOString(),
  };
}

/**
 * Écoute la bibliothèque Firestore de l'utilisateur. Le premier instantané sert
 * de base de fusion avec le cache local ; les suivants font foi.
 */
export function ecouterBibliotheque(
  uid: string,
  onEntrees: (entrees: EntreeBibliotheque[]) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  return onSnapshot(
    collectionFilms(uid),
    (instantane) => {
      const entrees = instantane.docs
        .map((document) => normaliserEntree(document.data(), document.id))
        .filter((entree): entree is EntreeBibliotheque => entree !== null);
      onEntrees(entrees);
    },
    (error) => {
      onErreur?.(error);
    },
  );
}

export async function enregistrerEntree(uid: string, entree: EntreeBibliotheque): Promise<void> {
  await setDoc(documentFilm(uid, entree.id), donneesFilm(entree), { merge: true });
}

export async function supprimerEntree(uid: string, id: number): Promise<void> {
  await deleteDoc(documentFilm(uid, id));
}

export async function enregistrerEntrees(uid: string, entrees: EntreeBibliotheque[]): Promise<void> {
  if (entrees.length === 0) return;

  const lot = writeBatch(exigerDb());
  for (const entree of entrees) {
    lot.set(documentFilm(uid, entree.id), donneesFilm(entree), { merge: true });
  }
  await lot.commit();
}

export async function lireBibliothequePublique(uid: string): Promise<EntreeBibliotheque[]> {
  const instantane = await getDocs(collectionFilms(uid));
  return instantane.docs
    .map((document) => normaliserEntree(document.data(), document.id))
    .filter((entree): entree is EntreeBibliotheque => entree !== null);
}
