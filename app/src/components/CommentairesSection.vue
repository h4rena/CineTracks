<template>
  <section class="commentaires">
    <div class="entete-section">
      <div>
        <h2 class="page-section-title">Avis de la communauté</h2>
        <p class="compteur">{{ nombre }} {{ nombre > 1 ? 'avis partagés' : 'avis partagé' }}</p>
      </div>
      <ion-icon :icon="chatbubblesOutline" class="icone-section" aria-hidden="true" />
    </div>

    <div v-if="montrerFormulaire" class="formulaire">
      <div class="auteur">
        <img v-if="profilAffiche.avatarPhoto" class="avatar" :src="profilAffiche.avatarPhoto" alt="" />
        <span v-else class="avatar">{{ profilAffiche.avatar }}</span>
        <div>
          <strong>{{ profilAffiche.pseudo }}</strong>
          <p>Partagez votre ressenti sur {{ mediaTitre }}.</p>
        </div>
      </div>

      <ion-textarea
        v-model="texte"
        class="champ-avis"
        placeholder="Qu'avez-vous pensé de ce titre ?"
        :auto-grow="true"
        :maxlength="800"
        :rows="3"
      />

      <div class="ligne-note">
        <span>Votre note</span>
        <RatingStars v-model="note" />
      </div>

      <p v-if="erreurLocale" class="erreur">{{ erreurLocale }}</p>

      <ion-button expand="block" class="btn-primaire" :disabled="envoi || !texte.trim()" @click="envoyer">
        <ion-spinner v-if="envoi" name="dots" slot="start" />
        <ion-icon v-else :icon="sendOutline" slot="start" />
        Publier mon avis
      </ion-button>
    </div>

    <div v-else class="invitation">
      <ion-icon :icon="chatbubbleEllipsesOutline" />
      <div>
        <strong>Envie de donner votre avis ?</strong>
        <p>Connectez-vous pour commenter et retrouver vos avis sur tous vos appareils.</p>
      </div>
      <ion-button fill="outline" size="small" class="btn-contour" :router-link="lienConnexion">Se connecter</ion-button>
    </div>

    <p v-if="erreur" class="erreur">{{ erreur }}</p>

    <div v-if="chargement" class="etat">
      <ion-spinner name="dots" />
    </div>

    <p v-else-if="commentaires.length === 0" class="etat-vide">
      Aucun avis pour le moment. Soyez la première personne à partager le vôtre.
    </p>

    <ul v-else class="liste-avis">
      <li v-for="commentaire in commentaires" :key="commentaire.id" class="avis">
        <button type="button" class="avatar-btn" @click="ouvrirProfil(commentaire.auteurId)">
          <img v-if="commentaire.auteurPhoto" class="avatar" :src="commentaire.auteurPhoto" alt="" />
          <span v-else class="avatar">{{ commentaire.auteurAvatar }}</span>
        </button>
        <div class="contenu">
          <div class="ligne-auteur">
            <button type="button" class="nom-auteur-btn" @click="ouvrirProfil(commentaire.auteurId)">
              <strong>{{ commentaire.auteurNom }}</strong>
            </button>
            <time :datetime="commentaire.creeLe">{{ dateCourte(commentaire.creeLe) }}</time>
          </div>
          <RatingStars v-if="commentaire.note" :model-value="commentaire.note" readonly />
          <p>{{ commentaire.texte }}</p>
        </div>
        <ion-button
          v-if="estASoi(commentaire)"
          fill="clear"
          size="small"
          class="btn-supprimer"
          title="Supprimer mon avis"
          @click="supprimer(commentaire)"
        >
          <ion-icon :icon="trashOutline" slot="icon-only" />
        </ion-button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { IonButton, IonIcon, IonSpinner, IonTextarea } from '@ionic/vue';
import { chatbubbleEllipsesOutline, chatbubblesOutline, sendOutline, trashOutline } from 'ionicons/icons';

import RatingStars from '@/components/RatingStars.vue';
import { estConnecte, uid } from '@/composables/useAuth';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useCommentaires } from '@/composables/useCommentaires';
import { useProfil } from '@/composables/useProfil';
import { useProfilPublic } from '@/composables/useProfilPublic';
import { estFirebaseConfigure } from '@/services/firebase';
import type { Commentaire } from '@/types/commentaire';
import type { TypeMedia } from '@/types/movie';

const props = defineProps<{
  mediaType: TypeMedia;
  mediaId: number;
  mediaTitre: string;
}>();

const { commentaires, chargement, erreur, nombre, publier, supprimer } = useCommentaires(
  props.mediaType,
  props.mediaId,
);
const { profilAffiche } = useProfil();
const { exigerConnexion } = useAuthGuard();
const { ouvrir: ouvrirProfilPublic } = useProfilPublic();
const route = useRoute();

const lienConnexion = computed(() => ({ path: '/connexion', query: { redirection: route.fullPath } }));

const texte = ref('');
const note = ref<number | null>(null);
const envoi = ref(false);
const erreurLocale = ref<string | null>(null);

const montrerFormulaire = computed(() => estConnecte.value || !estFirebaseConfigure);

function estASoi(commentaire: Commentaire): boolean {
  return commentaire.auteurId === (uid.value ?? 'local');
}

function ouvrirProfil(auteurId: string): void {
  if (!auteurId || auteurId === 'local') return;
  ouvrirProfilPublic(auteurId);
}

function dateCourte(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function envoyer(): Promise<void> {
  erreurLocale.value = null;

  if (estFirebaseConfigure && !estConnecte.value) {
    await exigerConnexion();
    return;
  }

  if (!texte.value.trim()) {
    erreurLocale.value = 'Écrivez un commentaire avant de publier.';
    return;
  }

  envoi.value = true;
  try {
    await publier(texte.value, note.value, profilAffiche.value);
    texte.value = '';
    note.value = null;
  } catch (e) {
    erreurLocale.value = e instanceof Error ? e.message : 'Impossible de publier votre avis.';
  } finally {
    envoi.value = false;
  }
}
</script>

<style scoped src="../css/CommentairesSection.css"></style>