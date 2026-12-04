import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { initialiserAuth, uid as uidAuth } from '@/composables/useAuth';
import { db } from '@/services/firebase';
import {
  chargerProfils,
  ecouterAbonnements,
  ecouterPublications,
  nePlusSuivre,
  publierPublication,
  supprimerPublication,
  suivreUtilisateur,
} from '@/services/socialFirestore';
import type { Desabonnement } from '@/services/socialFirestore';
import type { Movie } from '@/types/movie';
import type { Profil } from '@/types/profil';
import type { Publication, TypePublication } from '@/types/publication';

const publications = ref<Publication[]>([]);
const profils = ref<Profil[]>([]);
const abonnements = ref<string[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

let desabonnerAbonnements: Desabonnement | null = null;
let restauration: Promise<void> | null = null;
let uidActif: string | null = null;

function signalerErreur(error: unknown): void {
  console.error('Erreur sociale', error);
  erreur.value = 'La communauté est momentanément indisponible. Réessayez plus tard.';
}

export function restaurerSocial(): Promise<void> {
  if (restauration) return restauration;

  restauration = (async () => {
    await initialiserAuth();

    if (!db) {
      chargement.value = false;
      return;
    }

    try {
      ecouterPublications(
        (nouvelles) => {
          publications.value = nouvelles;
          chargement.value = false;
          erreur.value = null;
        },
        (error) => {
          signalerErreur(error);
          chargement.value = false;
        },
      );
    } catch (error) {
      signalerErreur(error);
      chargement.value = false;
    }

    const brancherAbonnements = (identifiant: string | null) => {
      uidActif = identifiant;
      desabonnerAbonnements?.();
      desabonnerAbonnements = null;
      abonnements.value = [];

      if (!identifiant || !db) return;

      try {
        desabonnerAbonnements = ecouterAbonnements(
          identifiant,
          (uids) => {
            abonnements.value = uids;
          },
          signalerErreur,
        );
      } catch (error) {
        signalerErreur(error);
      }
    };

    brancherAbonnements(uidAuth.value);
    watch(uidAuth, brancherAbonnements);
  })();

  return restauration;
}

interface SocialComposable {
  publications: Ref<Publication[]>;
  profils: Ref<Profil[]>;
  abonnements: Ref<string[]>;
  chargement: Ref<boolean>;
  erreur: Ref<string | null>;
  fil: ComputedRef<Publication[]>;
  estAbonne: (uid: string) => boolean;
  rafraichirProfils: () => Promise<void>;
  basculerAbonnement: (uid: string) => Promise<void>;
  publier: (media: Movie, auteur: Profil, type: TypePublication, texte: string, note: number | null) => Promise<void>;
  supprimer: (publication: Publication) => Promise<void>;
}

export function useSocial(): SocialComposable {
  const fil = computed(() => {
    const connecte = uidActif;
    if (!connecte || abonnements.value.length === 0) return publications.value;

    const autorises = new Set([connecte, ...abonnements.value]);
    return publications.value.filter((publication) => autorises.has(publication.auteurId));
  });

  function estAbonne(uid: string): boolean {
    return abonnements.value.includes(uid);
  }

  async function rafraichirProfils(): Promise<void> {
    if (!db) return;
    try {
      const tous = await chargerProfils();
      profils.value = uidActif ? tous.filter((profil) => profil.uid !== uidActif) : tous;
      erreur.value = null;
    } catch (error) {
      signalerErreur(error);
    }
  }

  async function basculerAbonnement(uid: string): Promise<void> {
    if (!uidActif) throw new Error('Connectez-vous pour suivre des membres.');
    if (uid === uidActif) return;

    if (estAbonne(uid)) {
      await nePlusSuivre(uidActif, uid);
    } else {
      await suivreUtilisateur(uidActif, uid);
    }
  }

  async function publier(
    media: Movie,
    auteur: Profil,
    type: TypePublication,
    texte: string,
    note: number | null,
  ): Promise<void> {
    if (!uidActif) throw new Error('Connectez-vous pour publier.');
    const contenu = texte.trim();
    if (!contenu) throw new Error('Écrivez quelques mots avant de publier.');

    await publierPublication({
      auteurId: uidActif,
      auteurNom: auteur.pseudo,
      auteurAvatar: auteur.avatar,
      auteurPhoto: auteur.avatarPhoto,
      type,
      mediaType: media.media_type === 'serie' ? 'serie' : 'film',
      mediaId: media.id,
      mediaTitre: media.title,
      mediaAffiche: media.poster_path,
      note,
      texte: contenu.slice(0, 800),
      creeLe: new Date().toISOString(),
    });
  }

  async function supprimer(publication: Publication): Promise<void> {
    if (!uidActif || publication.auteurId !== uidActif) return;
    await supprimerPublication(publication.id);
  }

  return {
    publications,
    profils,
    abonnements,
    chargement,
    erreur,
    fil,
    estAbonne,
    rafraichirProfils,
    basculerAbonnement,
    publier,
    supprimer,
  };
}
