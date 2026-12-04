<template>
  <article class="publication">
    <header class="entete">
      <button type="button" class="auteur-cliquable" @click="$emit('ouvrir-profil', publication.auteurId)">
        <img v-if="publication.auteurPhoto" class="avatar" :src="publication.auteurPhoto" alt="" />
        <span v-else class="avatar">{{ publication.auteurAvatar }}</span>
        <div class="auteur">
          <strong>{{ publication.auteurNom }}</strong>
          <time :datetime="publication.creeLe">{{ dateCourte(publication.creeLe) }}</time>
        </div>
      </button>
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

defineEmits<{ supprimer: [publication: Publication]; 'ouvrir-profil': [uid: string] }>();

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

<style scoped src="../css/PublicationCard.css"></style>