import { computed, onUnmounted, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { estConnecte, uid } from '@/composables/useAuth';
import {
  ajouterCommentaire,
  ecouterCommentaires,
  supprimerCommentaire as supprimerCommentaireDistant,
} from '@/services/commentairesFirestore';
import type { Desabonnement } from '@/services/commentairesFirestore';
import { db } from '@/services/firebase';
import { ecrire, lire } from '@/services/stockage';
import { estCommentaire } from '@/types/commentaire';
import type { Commentaire } from '@/types/commentaire';
import type { TypeMedia } from '@/types/movie';
import type { Profil } from '@/types/profil';

function cleCache(mediaType: TypeMedia, mediaId: number): string {
  return `cinetracks.commentaires.${mediaType}-${mediaId}`;
}

interface CommentairesComposable {
  commentaires: Ref<Commentaire[]>;
  chargement: Ref<boolean>;
  erreur: Ref<string | null>;
  nombre: ComputedRef<number>;
  publier: (texte: string, note: number | null, auteur: Profil) => Promise<void>;
  supprimer: (commentaire: Commentaire) => Promise<void>;
}

export function useCommentaires(mediaType: TypeMedia, mediaId: number): CommentairesComposable {
  const commentaires = ref<Commentaire[]>([]);
  const chargement = ref(true);
  const erreur = ref<string | null>(null);
  const mediaCle = `${mediaType}-${mediaId}`;

  let desabonner: Desabonnement | null = null;
  let generation = 0;

  async function chargerLocal(): Promise<void> {
    const cache = await lire(
      cleCache(mediaType, mediaId),
      [],
      (valeur): valeur is Commentaire[] => Array.isArray(valeur) && valeur.every(estCommentaire),
    );
    commentaires.value = cache.sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe));
  }

  async function activer(): Promise<void> {
    const generationCourante = ++generation;
    desabonner?.();
    desabonner = null;
    erreur.value = null;
    chargement.value = true;

    if (!db) {
      await chargerLocal();
      if (generationCourante === generation) chargement.value = false;
      return;
    }

    try {
      desabonner = ecouterCommentaires(
        mediaCle,
        (distants) => {
          if (generationCourante !== generation) return;
          commentaires.value = distants;
          chargement.value = false;
        },
        (error) => {
          if (generationCourante !== generation) return;
          console.error('Erreur de chargement des commentaires', error);

          // Sans compte, on retombe sur les avis enregistrés localement.
          if (!estConnecte.value) {
            void chargerLocal().finally(() => {
              if (generationCourante === generation) chargement.value = false;
            });
            return;
          }

          erreur.value = 'Impossible de charger les commentaires pour le moment.';
          chargement.value = false;
        },
      );
    } catch (error) {
      console.error('Erreur d’abonnement aux commentaires', error);
      await chargerLocal();
      if (generationCourante === generation) chargement.value = false;
    }
  }

  async function publier(texte: string, note: number | null, auteur: Profil): Promise<void> {
    const contenu = texte.trim();
    if (!contenu) throw new Error('Écrivez un commentaire avant de publier.');

    const commentaire: Omit<Commentaire, 'id'> = {
      auteurId: uid.value ?? 'local',
      auteurNom: auteur.pseudo,
      auteurAvatar: auteur.avatar,
      auteurPhoto: auteur.avatarPhoto,
      note,
      texte: contenu.slice(0, 800),
      creeLe: new Date().toISOString(),
    };

    if (db && estConnecte.value) {
      await ajouterCommentaire(mediaCle, commentaire);
      return;
    }

    const local: Commentaire = { ...commentaire, id: `local-${Date.now()}` };
    commentaires.value = [local, ...commentaires.value];
    await ecrire(cleCache(mediaType, mediaId), commentaires.value);
  }

  async function supprimer(commentaire: Commentaire): Promise<void> {
    commentaires.value = commentaires.value.filter((item) => item.id !== commentaire.id);

    if (db && !commentaire.id.startsWith('local-')) {
      try {
        await supprimerCommentaireDistant(mediaCle, commentaire.id);
      } catch (error) {
        console.error('Erreur de suppression du commentaire', error);
        erreur.value = 'Impossible de supprimer ce commentaire.';
        commentaires.value = [commentaire, ...commentaires.value].sort(
          (a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe),
        );
      }
      return;
    }

    await ecrire(cleCache(mediaType, mediaId), commentaires.value);
  }

  watch(
    [() => mediaType, () => mediaId],
    () => {
      void activer();
    },
    { immediate: true },
  );

  onUnmounted(() => {
    generation += 1;
    desabonner?.();
  });

  return {
    commentaires,
    chargement,
    erreur,
    nombre: computed(() => commentaires.value.length),
    publier,
    supprimer,
  };
}
