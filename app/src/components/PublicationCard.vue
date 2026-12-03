<template>
  <article class="publication">
    <header class="entete">
      <img v-if="publication.auteurPhoto" class="avatar" :src="publication.auteurPhoto" alt="" />
      <span v-else class="avatar">{{ publication.auteurAvatar }}</span>
      <div class="auteur">
        <strong>{{ publication.auteurNom }}</strong>
        <time :datetime="publication.creeLe">{{ dateCourte(publication.creeLe) }}</time>
      </div>
      <span class="badge-type" :class="publication.type">
        {{ publication.type === 'recommandation' ? 'Recommandation' : 'Avis' }}
      </span>
    </header>

    <p class="texte">{{ publication.texte }}</p>

    <router-link :to="chemin" class="media">
      <img v-if="affiche" :src="affiche" :alt="publication.mediaTitre" loading="lazy" />
      <div v-else class="affiche-vide"><ion-icon :icon="filmOutline" /></div>
      <div class="media-infos">
        <span class="media-type">{{ publication.mediaType === 'serie' ? 'Série' : 'Film' }}</span>
        <strong>{{ publication.mediaTitre }}</strong>
        <RatingStars v-if="publication.note" :model-value="publication.note" readonly />
      </div>
      <ion-icon :icon="chevronForwardOutline" class="chevron" aria-hidden="true" />
    </router-link>

    <footer v-if="estMoi" class="pied">
      <ion-button fill="clear" size="small" class="btn-supprimer" @click="$emit('supprimer', publication)">
        <ion-icon :icon="trashOutline" slot="start" />
        Supprimer
      </ion-button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonButton, IonIcon } from '@ionic/vue';
import { chevronForwardOutline, filmOutline, trashOutline } from 'ionicons/icons';

import RatingStars from '@/components/RatingStars.vue';
import { urlImage } from '@/services/tmdb';
import type { Publication } from '@/types/publication';

const props = defineProps<{ publication: Publication; estMoi: boolean }>();

defineEmits<{ supprimer: [publication: Publication] }>();

const affiche = computed(() => urlImage(props.publication.mediaAffiche, 'w185'));
const chemin = computed(() =>
  props.publication.mediaType === 'serie'
    ? `/serie/${props.publication.mediaId}`
    : `/movie/${props.publication.mediaId}`,
);

function dateCourte(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const maintenant = Date.now();
  const difference = maintenant - date.getTime();
  const minutes = Math.floor(difference / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  const jours = Math.floor(heures / 24);
  if (jours < 7) return `il y a ${jours} j`;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
</script>

<style scoped>
.publication {
  padding: 0.95rem;
  border-radius: var(--ct-radius);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
}

.entete {
  display: flex;
  align-items: center;
  gap: 0.65rem;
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
  font-size: 1.05rem;
  object-fit: cover;
  overflow: hidden;
}

.auteur {
  flex: 1;
  min-width: 0;
}

.auteur strong {
  display: block;
  font-size: 0.86rem;
  color: var(--ct-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.auteur time {
  font-size: 0.7rem;
  color: var(--ct-dim);
}

.badge-type {
  flex-shrink: 0;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  background: rgba(138, 111, 209, 0.16);
  border: 1px solid rgba(138, 111, 209, 0.3);
  color: #c9b9f5;
}

.badge-type.recommandation {
  background: var(--ct-gold-soft);
  border-color: rgba(242, 184, 75, 0.35);
  color: var(--ct-gold);
}

.texte {
  margin: 0.8rem 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: #ded8e5;
  overflow-wrap: anywhere;
}

.media {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.55rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.05);
  text-decoration: none;
}

.media img,
.affiche-vide {
  width: 44px;
  height: 62px;
  flex-shrink: 0;
  border-radius: 8px;
  object-fit: cover;
  background: #0d0c12;
}

.affiche-vide {
  display: grid;
  place-items: center;
  color: var(--ct-dim);
}

.media-infos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.media-type {
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ct-gold);
}

.media-infos strong {
  font-size: 0.84rem;
  color: var(--ct-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chevron {
  color: var(--ct-dim);
  flex-shrink: 0;
}

.pied {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.35rem;
}

.btn-supprimer {
  --color: var(--ct-dim);
  margin: 0;
}

.btn-supprimer:hover {
  --color: var(--ion-color-danger);
}
</style>
