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

<style scoped>
.grille {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
  padding: 0.5rem 1rem 1.5rem;
}

@media (min-width: 720px) {
  .grille {
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  }
}

.etat-centre {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 3rem 1.5rem;
  text-align: center;
  color: var(--ct-muted);
}

.etat-vide {
  font-size: 0.95rem;
  margin: 0;
}

.etat-erreur p {
  margin: 0;
  color: var(--ion-color-danger);
  max-width: 28rem;
}
</style>
