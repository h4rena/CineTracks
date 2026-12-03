<template>
  <ion-card button class="film-carte" :router-link="`/movie/${film.id}`">
    <div class="affiche">
      <img v-if="affiche" :src="affiche" :alt="film.title" loading="lazy" />
      <div v-else class="affiche-manquante">
        <ion-icon :icon="filmOutline" aria-hidden="true" />
        <span>{{ film.title }}</span>
      </div>
      <ion-badge v-if="film.vote_average > 0" class="note"> {{ formatNote(film.vote_average) }} ★ </ion-badge>
    </div>

    <ion-card-header>
      <ion-card-title>{{ film.title }}</ion-card-title>
      <ion-card-subtitle>{{ annee }}</ion-card-subtitle>
    </ion-card-header>

    <ion-card-content>
      <ion-button fill="clear" size="small" @click.stop.prevent="changerFavori">
        <ion-icon :icon="entree?.favori ? heart : heartOutline" slot="icon-only" />
      </ion-button>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonIcon,
} from '@ionic/vue';
import { filmOutline, heart, heartOutline } from 'ionicons/icons';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useBibliotheque } from '@/composables/useBibliotheque';
import { formatNote } from '@/utils/format';
import { urlImage } from '@/services/tmdb';
import type { Movie } from '@/types/movie';

const props = defineProps<{ film: Movie }>();

const { entrees, ajouter, basculerFavori } = useBibliotheque();
const { exigerConnexion } = useAuthGuard();

const affiche = computed(() => urlImage(props.film.poster_path, 'w342'));
const annee = computed(() => props.film.release_date.slice(0, 4) || 'Année inconnue');
const entree = computed(() => entrees.value.find((item) => item.id === props.film.id));

async function changerFavori(): Promise<void> {
  if (!(await exigerConnexion())) return;

  if (!entree.value) ajouter(props.film);
  basculerFavori(props.film.id);
}
</script>

<style scoped>
.film-carte {
  margin: 0;
  height: 100%;
}

.affiche {
  position: relative;
  aspect-ratio: 2 / 3;
  background: #000;
  overflow: hidden;
}

.affiche img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.affiche-manquante {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 100%;
  padding: 1rem;
  text-align: center;
  color: #aaa;
}

.affiche-manquante ion-icon {
  font-size: 2rem;
}

.note {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
}

ion-card-title {
  font-size: 0.95rem;
}

ion-card-subtitle {
  font-size: 0.75rem;
}
</style>
