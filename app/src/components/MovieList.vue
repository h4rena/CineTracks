<template>
  <div v-if="chargement" class="etat-centre">
    <ion-spinner />
  </div>

  <div v-else-if="erreur" class="etat-centre etat-erreur">
    <p>{{ erreur }}</p>
    <ion-button fill="outline" @click="$emit('reessayer')">Réessayer</ion-button>
  </div>

  <p v-else-if="films.length === 0" class="etat-centre etat-vide">{{ messageVide }}</p>

  <div v-else class="grille">
    <MovieCard
      v-for="film in films"
      :key="`${film.media_type ?? 'film'}-${film.id}`"
      :film="film"
      :suivre-sortie="suivreSortie"
    />
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonSpinner } from '@ionic/vue';

import MovieCard from '@/components/MovieCard.vue';
import type { Movie } from '@/types/movie';

withDefaults(
  defineProps<{
    films: Movie[];
    chargement?: boolean;
    erreur?: string | null;
    messageVide?: string;
    suivreSortie?: boolean;
  }>(),
  {
    chargement: false,
    erreur: null,
    messageVide: 'Aucun film trouvé.',
    suivreSortie: false,
  },
);

defineEmits<{ reessayer: [] }>();
</script>

<style scoped src="../css/MovieList.css"></style>