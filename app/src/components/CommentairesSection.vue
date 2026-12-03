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
        <img v-if="commentaire.auteurPhoto" class="avatar" :src="commentaire.auteurPhoto" alt="" />
        <span v-else class="avatar">{{ commentaire.auteurAvatar }}</span>
        <div class="contenu">
          <div class="ligne-auteur">
            <strong>{{ commentaire.auteurNom }}</strong>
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

<style scoped>
.commentaires {
  padding: 1.25rem 1.15rem 2.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.entete-section {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.page-section-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ct-text);
}

.compteur {
  margin: 0.2rem 0 0;
  font-size: 0.78rem;
  color: var(--ct-muted);
}

.icone-section {
  font-size: 1.4rem;
  color: var(--ct-gold);
  flex-shrink: 0;
}

.formulaire {
  margin-top: 1rem;
  padding: 1rem;
  border-radius: var(--ct-radius);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
}

.auteur {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}

.auteur strong {
  font-size: 0.9rem;
  color: var(--ct-text);
}

.auteur p {
  margin: 0.15rem 0 0;
  font-size: 0.76rem;
  color: var(--ct-muted);
}

.avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--ct-gold-soft);
  border: 1px solid rgba(242, 184, 75, 0.3);
  font-size: 1.1rem;
  object-fit: cover;
  overflow: hidden;
}

.champ-avis {
  margin-top: 0.9rem;
  --background: rgba(255, 255, 255, 0.04);
  --color: var(--ct-text);
  --placeholder-color: var(--ct-dim);
  --padding-start: 12px;
  --padding-end: 12px;
  --padding-top: 10px;
  --padding-bottom: 10px;
  border: 1px solid var(--ct-border);
  border-radius: 12px;
}

.ligne-note {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0.85rem 0;
  font-size: 0.8rem;
  color: var(--ct-muted);
}

.btn-primaire {
  --background: var(--ct-gold);
  --color: #14121a;
  --border-radius: 12px;
  --box-shadow: none;
  margin: 0;
}

.invitation {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 0.9rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(138, 111, 209, 0.1);
  border: 1px solid rgba(138, 111, 209, 0.22);
}

.invitation > ion-icon {
  font-size: 1.5rem;
  color: var(--ct-violet);
}

.invitation div {
  flex: 1;
  min-width: 160px;
}

.invitation strong {
  font-size: 0.86rem;
  color: var(--ct-text);
}

.invitation p {
  margin: 0.15rem 0 0;
  font-size: 0.75rem;
  color: var(--ct-muted);
}

.btn-contour {
  --color: var(--ct-text);
  --border-color: var(--ct-border);
  --border-radius: 999px;
  margin: 0;
}

.erreur {
  margin: 0.6rem 0;
  font-size: 0.8rem;
  color: var(--ion-color-danger);
}

.etat {
  display: grid;
  place-items: center;
  padding: 1.5rem 0;
}

.etat-vide {
  margin: 1rem 0 0;
  font-size: 0.86rem;
  color: var(--ct-muted);
  line-height: 1.5;
}

.liste-avis {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.avis {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  padding: 0.85rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.contenu {
  flex: 1;
  min-width: 0;
}

.ligne-auteur {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem;
}

.ligne-auteur strong {
  font-size: 0.85rem;
  color: var(--ct-text);
}

.ligne-auteur time {
  font-size: 0.7rem;
  color: var(--ct-dim);
}

.contenu p {
  margin: 0.4rem 0 0;
  font-size: 0.86rem;
  line-height: 1.55;
  color: #d3cdd9;
  overflow-wrap: anywhere;
}

.btn-supprimer {
  --color: var(--ct-dim);
  margin: 0;
  min-height: 28px;
}

.btn-supprimer:hover {
  --color: var(--ion-color-danger);
}
</style>
