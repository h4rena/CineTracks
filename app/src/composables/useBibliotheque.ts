import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { initialiserAuth, uid as uidAuth } from '@/composables/useAuth';
import {
  ecouterBibliotheque,
  enregistrerEntree,
  enregistrerEntrees,
  supprimerEntree as supprimerEntreeDistante,
} from '@/services/bibliothequeFirestore';
import type { Desabonnement } from '@/services/bibliothequeFirestore';
import { ecrire, lire } from '@/services/stockage';
import { estEntreeBibliotheque } from '@/types/bibliotheque';
import type { EntreeBibliotheque, StatutFilm } from '@/types/bibliotheque';
import type { Movie } from '@/types/movie';

export type { EntreeBibliotheque, StatutFilm } from '@/types/bibliotheque';

type FilmAjoutable = Pick<Movie, 'id' | 'title' | 'poster_path'>;

interface Bibliotheque {
  entrees: Ref<EntreeBibliotheque[]>;
  favoris: ComputedRef<EntreeBibliotheque[]>;
  aVoir: ComputedRef<EntreeBibliotheque[]>;
  vus: ComputedRef<EntreeBibliotheque[]>;
  erreurSynchronisation: Ref<string | null>;
  estPresent: (id: number) => boolean;
  ajouter: (film: FilmAjoutable, statut?: StatutFilm) => void;
  retirer: (id: number) => void;
  definirStatut: (id: number, statut: StatutFilm) => void;
  noter: (id: number, note: number | null) => void;
  basculerFavori: (id: number) => void;
}

const CLE_INVITE = 'cinetracks.bibliotheque';
const PREFIXE_CLE_UTILISATEUR = 'cinetracks.bibliotheque.';

const entrees = ref<EntreeBibliotheque[]>([]);
const erreurSynchronisation = ref<string | null>(null);

let uidActif: string | null = null;
let desabonnerFirestore: Desabonnement | null = null;
let generation = 0;

function cleCache(uid: string | null): string {
  return uid ? `${PREFIXE_CLE_UTILISATEUR}${uid}` : CLE_INVITE;
}

function validerListe(valeur: unknown): valeur is EntreeBibliotheque[] {
  return Array.isArray(valeur) && valeur.every(estEntreeBibliotheque);
}

async function lireCache(cle: string): Promise<EntreeBibliotheque[]> {
  return lire(cle, [], validerListe);
}

function horodatage(entree: EntreeBibliotheque): number {
  return Date.parse(entree.misAJourLe ?? entree.ajouteLe) || 0;
}

/**
 * Fusionne plusieurs listes par identifiant en gardant la version la plus
 * récente. À horodatage égal, la première occurrence est conservée.
 */
function fusionner(...listes: EntreeBibliotheque[][]): EntreeBibliotheque[] {
  const parId = new Map<number, EntreeBibliotheque>();
  for (const liste of listes) {
    for (const entree of liste) {
      const existante = parId.get(entree.id);
      if (!existante || horodatage(entree) > horodatage(existante)) {
        parId.set(entree.id, entree);
      }
    }
  }
  return Array.from(parId.values());
}

function signalerErreurSynchronisation(error: unknown): void {
  console.error('Erreur de synchronisation Firestore', error);
  erreurSynchronisation.value =
    'La synchronisation Firestore est indisponible. Vos modifications restent enregistrées localement.';
}

function synchroniserEntree(entree: EntreeBibliotheque): void {
  if (!uidActif) return;
  void enregistrerEntree(uidActif, entree).catch(signalerErreurSynchronisation);
}

function supprimerEntreeDistanteParId(id: number): void {
  if (!uidActif) return;
  void supprimerEntreeDistante(uidActif, id).catch(signalerErreurSynchronisation);
}

async function activerUtilisateur(identifiant: string | null): Promise<void> {
  const generationCourante = ++generation;

  desabonnerFirestore?.();
  desabonnerFirestore = null;
  uidActif = identifiant;
  erreurSynchronisation.value = null;

  const cacheUtilisateur = await lireCache(cleCache(identifiant));
  if (generationCourante !== generation) return;

  if (!identifiant) {
    entrees.value = cacheUtilisateur;
    return;
  }

  // Les films ajoutés sans compte sont migrés vers le compte au moment de la connexion.
  const cacheInvite = await lireCache(CLE_INVITE);
  if (generationCourante !== generation) return;

  entrees.value = cacheUtilisateur;
  let premierInstantane = true;

  try {
    desabonnerFirestore = ecouterBibliotheque(
      identifiant,
      (entreesDistantes) => {
        if (generationCourante !== generation) return;

        erreurSynchronisation.value = null;

        if (premierInstantane) {
          premierInstantane = false;

          // Firestore fait foi, puis on récupère les ajouts locaux absents du cloud.
          const locales = fusionner(entrees.value, cacheInvite);
          const fusion = fusionner(entreesDistantes, locales);
          entrees.value = fusion;

          const distantesParId = new Map(entreesDistantes.map((entree) => [entree.id, entree]));
          const aEnvoyer = fusion.filter((entree) => {
            const distante = distantesParId.get(entree.id);
            return !distante || horodatage(entree) > horodatage(distante);
          });

          if (aEnvoyer.length > 0) {
            void enregistrerEntrees(identifiant, aEnvoyer)
              .then(() => {
                if (cacheInvite.length > 0) return ecrire(CLE_INVITE, []);
                return undefined;
              })
              .catch(signalerErreurSynchronisation);
          } else if (cacheInvite.length > 0) {
            void ecrire(CLE_INVITE, []).catch(() => undefined);
          }
        } else {
          entrees.value = entreesDistantes;
        }
      },
      signalerErreurSynchronisation,
    );
  } catch (error) {
    signalerErreurSynchronisation(error);
  }
}

/**
 * Charge le cache local adapté à l'utilisateur, puis branche la synchronisation
 * Firestore. Appelée au démarrage par `main.ts`.
 */
export async function restaurerBibliotheque(): Promise<void> {
  await initialiserAuth();
  await activerUtilisateur(uidAuth.value);

  watch(
    entrees,
    (nouvellesEntrees) => {
      void ecrire(cleCache(uidActif), nouvellesEntrees).catch((error) => {
        console.error('Erreur d’écriture du cache local', error);
      });
    },
    { deep: true },
  );

  watch(uidAuth, (nouvelUid) => {
    void activerUtilisateur(nouvelUid);
  });
}

export function useBibliotheque(): Bibliotheque {
  const favoris = computed(() => entrees.value.filter((entree) => entree.favori));
  const aVoir = computed(() => entrees.value.filter((entree) => entree.statut === 'a_voir'));
  const vus = computed(() => entrees.value.filter((entree) => entree.statut === 'vu'));

  function estPresent(id: number): boolean {
    return entrees.value.some((entree) => entree.id === id);
  }

  function ajouter(film: FilmAjoutable, statut: StatutFilm = 'a_voir'): void {
    if (estPresent(film.id)) return;

    const entree: EntreeBibliotheque = {
      id: film.id,
      titre: film.title,
      affiche: film.poster_path,
      note: null,
      favori: false,
      statut,
      ajouteLe: new Date().toISOString(),
      misAJourLe: new Date().toISOString(),
    };

    entrees.value.push(entree);
    synchroniserEntree(entree);
  }

  function retirer(id: number): void {
    entrees.value = entrees.value.filter((entree) => entree.id !== id);
    supprimerEntreeDistanteParId(id);
  }

  function definirStatut(id: number, statut: StatutFilm): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (!entree) return;

    entree.statut = statut;
    entree.misAJourLe = new Date().toISOString();
    synchroniserEntree(entree);
  }

  function noter(id: number, note: number | null): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (!entree) return;

    entree.note = note;
    entree.misAJourLe = new Date().toISOString();
    synchroniserEntree(entree);
  }

  function basculerFavori(id: number): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (!entree) return;

    entree.favori = !entree.favori;
    entree.misAJourLe = new Date().toISOString();
    synchroniserEntree(entree);
  }

  return {
    entrees,
    favoris,
    aVoir,
    vus,
    erreurSynchronisation,
    estPresent,
    ajouter,
    retirer,
    definirStatut,
    noter,
    basculerFavori,
  };
}
