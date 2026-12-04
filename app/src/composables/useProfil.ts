import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { email as emailAuth, estAnonyme, initialiserAuth, uid as uidAuth } from '@/composables/useAuth';
import { db } from '@/services/firebase';
import { ecouterProfil, enregistrerProfil as enregistrerProfilDistant } from '@/services/profilFirestore';
import type { Desabonnement } from '@/services/profilFirestore';
import { ecrire, lire } from '@/services/stockage';
import { estProfil, initialeProfil, normaliserProfil, profilParDefaut } from '@/types/profil';
import type { Profil } from '@/types/profil';

const CLE_INVITE = 'cinetracks.profil';
const PREFIXE_CLE_UTILISATEUR = 'cinetracks.profil.';

type ChampsProfilModifiables = Partial<Pick<Profil, 'pseudo' | 'bio' | 'avatar' | 'avatarPhoto' | 'genrePrefere'>>;

const profil = ref<Profil | null>(null);
const erreurSynchronisation = ref<string | null>(null);

let uidActif: string | null = null;
let desabonner: Desabonnement | null = null;
let generation = 0;
let restauration: Promise<void> | null = null;

function cleCache(uid: string | null): string {
  return uid ? `${PREFIXE_CLE_UTILISATEUR}${uid}` : CLE_INVITE;
}

function signalerErreur(error: unknown): void {
  console.error('Erreur de synchronisation du profil', error);
  erreurSynchronisation.value = 'La synchronisation du profil est indisponible. Vos modifications restent locales.';
}

async function lireCache(uid: string | null): Promise<Profil | null> {
  const cache = await lire<Profil | null>(cleCache(uid), null, (valeur): valeur is Profil | null =>
    valeur === null ? true : estProfil(valeur),
  );

  if (!cache || cache.uid !== (uid ?? 'local')) return null;

  // Complète les anciens profils enregistrés avant l’ajout de la photo.
  return normaliserProfil(cache, uid ?? 'local');
}

async function activerUtilisateur(identifiant: string | null): Promise<void> {
  const generationCourante = ++generation;

  desabonner?.();
  desabonner = null;
  uidActif = identifiant;
  erreurSynchronisation.value = null;

  const cache = await lireCache(identifiant);
  if (generationCourante !== generation) return;

  // Un profil créé sans compte est repris lors de la première connexion.
  const cacheInvite = identifiant ? await lireCache(null) : null;
  if (generationCourante !== generation) return;

  profil.value = cache;

  if (!identifiant || !db) return;

  try {
    desabonner = ecouterProfil(
      identifiant,
      (distant) => {
        if (generationCourante !== generation) return;
        erreurSynchronisation.value = null;

        if (distant) {
          profil.value = distant;
          void ecrire(cleCache(identifiant), distant).catch(() => undefined);
          return;
        }

        const base = profil.value ?? cacheInvite;
        const local = base
          ? { ...base, uid: identifiant, misAJourLe: new Date().toISOString() }
          : profilParDefaut(identifiant, emailAuth.value, estAnonyme.value);

        profil.value = local;
        void enregistrerProfilDistant(local)
          .then(() => Promise.all([ecrire(cleCache(identifiant), local), ecrire(CLE_INVITE, null)]))
          .catch(signalerErreur);
      },
      signalerErreur,
    );
  } catch (error) {
    signalerErreur(error);
  }
}

export function restaurerProfil(): Promise<void> {
  if (restauration) return restauration;

  restauration = (async () => {
    await initialiserAuth();
    await activerUtilisateur(uidAuth.value);

    watch(uidAuth, (nouvelUid) => {
      void activerUtilisateur(nouvelUid);
    });
  })();

  return restauration;
}

interface ProfilComposable {
  profil: Ref<Profil | null>;
  profilAffiche: ComputedRef<Profil>;
  initiale: ComputedRef<string>;
  erreurSynchronisation: Ref<string | null>;
  enregistrer: (modifications: ChampsProfilModifiables) => Promise<void>;
}

export function useProfil(): ProfilComposable {
  const profilAffiche = computed(() => profil.value ?? profilParDefaut(uidActif ?? 'local', emailAuth.value, estAnonyme.value));
  const initiale = computed(() => initialeProfil(profil.value, emailAuth.value));

  async function enregistrer(modifications: ChampsProfilModifiables): Promise<void> {
    const uid = uidActif ?? 'local';
    const base = profil.value ?? profilParDefaut(uid, emailAuth.value, estAnonyme.value);
    const suivant: Profil = {
      ...base,
      ...modifications,
      uid,
      pseudo: (modifications.pseudo ?? base.pseudo).trim().slice(0, 32) || 'Cinéphile',
      bio: (modifications.bio ?? base.bio).trim().slice(0, 160),
      misAJourLe: new Date().toISOString(),
    };

    profil.value = suivant;
    await ecrire(cleCache(uidActif), suivant);

    if (uid !== 'local' && db) {
      try {
        await enregistrerProfilDistant(suivant);
        erreurSynchronisation.value = null;
      } catch (error) {
        signalerErreur(error);
      }
    }
  }

  return { profil, profilAffiche, initiale, erreurSynchronisation, enregistrer };
}
