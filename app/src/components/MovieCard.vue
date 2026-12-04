<template>
  <ion-card button class="film-carte" :router-link="chemin">
    <div class="affiche">
      <img v-if="affiche" :src="affiche" :alt="film.title" loading="lazy" />
      <div v-else class="affiche-manquante">
        <ion-icon :icon="filmOutline" aria-hidden="true" />
        <span>{{ film.title }}</span>
      </div>
      <div class="affiche-overlay" />
      <ion-badge v-if="film.vote_average > 0" class="note">
        <ion-icon :icon="star" aria-hidden="true" />
        {{ formatNote(film.vote_average) }}
      </ion-badge>
      <button
        type="button"
        class="favori-btn"
        :class="{ actif: estActif }"
        :aria-label="libelleAction"
        @click.stop.prevent="changerAction"
      >
        <ion-icon :icon="iconeAction" />
      </button>
    </div>

    <ion-card-header class="carte-corps">
      <ion-card-title>{{ film.title }}</ion-card-title>
      <ion-card-subtitle>{{ sousTitre }}</ion-card-subtitle>
    </ion-card-header>
  </ion-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonBadge, IonCard, IonCardHeader, IonCardSubtitle, IonCardTitle, IonIcon } from '@ionic/vue';
import { bookmark, bookmarkOutline, filmOutline, heart, heartOutline, star } from 'ionicons/icons';

import { estConnecte } from '@/composables/useAuth';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useBibliotheque } from '@/composables/useBibliotheque';
import { useSuivis } from '@/composables/useSuivis';
import { estFirebaseConfigure } from '@/services/firebase';
import { cheminMedia, typeDeMedia } from '@/types/movie';
import type { Movie } from '@/types/movie';
import { formatNote } from '@/utils/format';
import { urlImage } from '@/services/tmdb';

const props = defineProps<{ film: Movie; suivreSortie?: boolean }>();

const { entrees, ajouter, basculerFavori } = useBibliotheque();
const { estSuivi, basculerSuivi } = useSuivis();
const { exigerConnexion } = useAuthGuard();

const estSerie = computed(() => typeDeMedia(props.film) === 'serie');
const modeSuivi = computed(() => estSerie.value || Boolean(props.suivreSortie));
const chemin = computed(() => cheminMedia(props.film));
const affiche = computed(() => urlImage(props.film.poster_path, 'w342'));
const annee = computed(() => props.film.release_date.slice(0, 4) || 'Date inconnue');
const sousTitre = computed(() => (estSerie.value ? `Série · ${annee.value}` : annee.value));

const entree = computed(() => (modeSuivi.value ? undefined : entrees.value.find((item) => item.id === props.film.id)));
const estActif = computed(() =>
  modeSuivi.value ? estSuivi(typeDeMedia(props.film), props.film.id) : Boolean(entree.value?.favori),
);
const iconeAction = computed(() => {
  if (modeSuivi.value) return estActif.value ? bookmark : bookmarkOutline;
  return estActif.value ? heart : heartOutline;
});
const libelleAction = computed(() => {
  if (modeSuivi.value) return estActif.value ? 'Ne plus suivre la sortie' : 'Suivre la sortie';
  return estActif.value ? 'Retirer des favoris' : 'Ajouter aux favoris';
});

async function changerAction(): Promise<void> {
  if (modeSuivi.value) {
    if (estFirebaseConfigure && !estConnecte.value && !(await exigerConnexion())) return;
    basculerSuivi(props.film);
    return;
  }

  if (!(await exigerConnexion())) return;

  if (!entree.value) ajouter(props.film);
  basculerFavori(props.film.id);
}
</script>

<style scoped src="../css/MovieCard.css"></style>