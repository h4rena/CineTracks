<template>
  <div v-if="chargement" class="ion-text-center ion-padding">
    <ion-spinner />
  </div>

  <div v-else-if="erreur" class="ion-padding">
    <ion-text color="danger">
      <p>{{ erreur }}</p>
    </ion-text>
    <ion-button expand="block" @click="$emit('reessayer')">Réessayer</ion-button>
  </div>

  <p v-else-if="films.length === 0" class="ion-padding ion-text-center">
    {{ messageVide }}
  </p>

  <div v-else class="grille">
    <MovieCard v-for="film in films" :key="film.id" :film="film" />
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonSpinner, IonText } from '@ionic/vue';
import MovieCard from '@/components/MovieCard.vue';
import type { Movie } from '@/types/movie';

withDefaults(
  defineProps<{
    films: Movie[];
    chargement?: boolean;
    erreur?: string | null;
    messageVide?: string;
  }>(),
  {
    chargement: false,
    erreur: null,
    messageVide: 'Aucun film trouvé.',
  },
);

defineEmits<{ reessayer: [] }>();
</script>

<style scoped>
.grille {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 0.75rem;
  padding: 0.75rem;
}
</style>
