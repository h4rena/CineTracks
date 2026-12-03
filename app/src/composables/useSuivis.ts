import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { initialiserAuth, uid as uidAuth } from '@/composables/useAuth';
import { db } from '@/services/firebase';
import { ecrire, lire } from '@/services/stockage';
import { ecouterSuivis, enregistrerSuivi, supprimerSuivi } from '@/services/suivisFirestore';
import type { Desabonnement } from '@/services/suivisFirestore';
import type { Movie, TypeMedia } from '@/types/movie';
import { cleSuivi, estSuiviMedia } from '@/types/suivi';
import type { SuiviMedia } from '@/types/suivi';

const CLE_INVITE = 'cinetracks.suivis';
const PREFIXE_CLE_UTILISATEUR = 'cinetracks.suivis.';

const suivis = ref<SuiviMedia[]>([]);
const erreurSynchronisation = ref<string | null>(null);

let uidActif: string | null = null;
let desabonnerFirestore: Desabonnement | null = null;
let generation = 0;
let restauration: Promise<void> | null = null;

function cleCache(uid: string | null): string {
  return uid ? `${PREFIXE_CLE_UTILISATEUR}${uid}` : CLE_INVITE;
}

function validerListe(valeur: unknown): valeur is SuiviMedia[] {
  return Array.isArray(valeur) && valeur.every(estSuiviMedia);
}

async function lireCache(cle: string): Promise<SuiviMedia[]> {
  return lire(cle, [], validerListe);
}

function fusionner(...listes: SuiviMedia[][]): SuiviMedia[] {
  const parCle = new Map<string, SuiviMedia>();
  for (const liste of listes) {
    for (const suivi of liste) {
      if (!parCle.has(suivi.cle)) parCle.set(suivi.cle, suivi);
    }
  }
  return Array.from(parCle.values());
}

function signalerErreur(error: unknown): void {
  console.error('Erreur de synchronisation des suivis', error);
  erreurSynchronisation.value =
    'La synchronisation des sorties à venir est indisponible. Vos suivis restent enregistrés localement.';
}

function synchroniser(suivi: SuiviMedia): void {
  if (!uidActif || !db) return;
  void enregistrerSuivi(uidActif, suivi).catch(signalerErreur);
}

function supprimerDistant(cle: string): void {
  if (!uidActif || !db) return;
  void supprimerSuivi(uidActif, cle).catch(signalerErreur);
}

async function activerUtilisateur(identifiant: string | null): Promise<void> {
  const generationCourante = ++generation;

  desabonnerFirestore?.();
  desabonnerFirestore = null;
  uidActif = identifiant;
  erreurSynchronisation.value = null;

  const cache = await lireCache(cleCache(identifiant));
  if (generationCourante !== generation) return;

  if (!identifiant) {
    suivis.value = cache;
    return;
  }

  const cacheInvite = await lireCache(CLE_INVITE);
  if (generationCourante !== generation) return;

  suivis.value = fusionner(cache, cacheInvite);

  if (!db) return;

  let premierInstantane = true;
  try {
    desabonnerFirestore = ecouterSuivis(
      identifiant,
      (distants) => {
        if (generationCourante !== generation) return;
        erreurSynchronisation.value = null;

        if (premierInstantane) {
          premierInstantane = false;
          const fusion = fusionner(distants, suivis.value);
          suivis.value = fusion;

          const connus = new Set(distants.map((suivi) => suivi.cle));
          const aEnvoyer = fusion.filter((suivi) => !connus.has(suivi.cle));
          if (aEnvoyer.length > 0) {
            void Promise.all(aEnvoyer.map((suivi) => enregistrerSuivi(identifiant, suivi)))
              .then(() => ecrire(CLE_INVITE, []))
              .catch(signalerErreur);
          } else {
            void ecrire(CLE_INVITE, []).catch(() => undefined);
          }
        } else {
          suivis.value = distants;
        }
      },
      signalerErreur,
    );
  } catch (error) {
    signalerErreur(error);
  }
}

export function restaurerSuivis(): Promise<void> {
  if (restauration) return restauration;

  restauration = (async () => {
    await initialiserAuth();
    await activerUtilisateur(uidAuth.value);

    watch(
      suivis,
      (nouvellesSuivis) => {
        void ecrire(cleCache(uidActif), nouvellesSuivis).catch((error) => {
          console.error('Erreur d’écriture du cache local des suivis', error);
        });
      },
      { deep: true },
    );

    watch(uidAuth, (nouvelUid) => {
      void activerUtilisateur(nouvelUid);
    });
  })();

  return restauration;
}

interface SuivisComposable {
  suivis: Ref<SuiviMedia[]>;
  erreurSynchronisation: Ref<string | null>;
  estSuivi: (mediaType: TypeMedia, id: number) => boolean;
  basculerSuivi: (media: Movie) => void;
  retirerSuivi: (mediaType: TypeMedia, id: number) => void;
  total: ComputedRef<number>;
}

export function useSuivis(): SuivisComposable {
  const total = computed(() => suivis.value.length);

  function estSuivi(mediaType: TypeMedia, id: number): boolean {
    const cle = cleSuivi(mediaType, id);
    return suivis.value.some((suivi) => suivi.cle === cle);
  }

  function basculerSuivi(media: Movie): void {
    const mediaType: TypeMedia = media.media_type === 'serie' ? 'serie' : 'film';
    const cle = cleSuivi(mediaType, media.id);

    if (estSuivi(mediaType, media.id)) {
      retirerSuivi(mediaType, media.id);
      return;
    }

    const suivi: SuiviMedia = {
      cle,
      mediaType,
      id: media.id,
      titre: media.title,
      affiche: media.poster_path,
      dateSortie: media.release_date,
      suiviLe: new Date().toISOString(),
    };

    suivis.value.push(suivi);
    synchroniser(suivi);
  }

  function retirerSuivi(mediaType: TypeMedia, id: number): void {
    const cle = cleSuivi(mediaType, id);
    suivis.value = suivis.value.filter((suivi) => suivi.cle !== cle);
    supprimerDistant(cle);
  }

  return { suivis, erreurSynchronisation, estSuivi, basculerSuivi, retirerSuivi, total };
}
