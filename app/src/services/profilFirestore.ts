import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';

import { db } from '@/services/firebase';
import { normaliserProfil } from '@/types/profil';
import type { Profil } from '@/types/profil';

export type Desabonnement = () => void;

function exigerDb() {
  if (!db) throw new Error('Firestore n’est pas configuré.');
  return db;
}

export function ecouterProfil(
  uid: string,
  onProfil: (profil: Profil | null) => void,
  onErreur?: (error: Error) => void,
): Desabonnement {
  return onSnapshot(
    doc(exigerDb(), 'profils', uid),
    (instantane) => {
      onProfil(instantane.exists() ? normaliserProfil(instantane.data(), uid) : null);
    },
    (error) => onErreur?.(error),
  );
}

export async function enregistrerProfil(profil: Profil): Promise<void> {
  await setDoc(
    doc(exigerDb(), 'profils', profil.uid),
    {
      pseudo: profil.pseudo,
      bio: profil.bio,
      avatar: profil.avatar,
      avatarPhoto: profil.avatarPhoto ?? null,
      genrePrefere: profil.genrePrefere,
      misAJourLe: profil.misAJourLe,
    },
    { merge: true },
  );
}

export async function lireProfilPublic(uid: string): Promise<Profil | null> {
  const instantane = await getDoc(doc(exigerDb(), 'profils', uid));
  return instantane.exists() ? normaliserProfil(instantane.data(), uid) : null;
}
