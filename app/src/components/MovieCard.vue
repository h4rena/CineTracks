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

<style scoped>
.film-carte {
  margin: 0;
  height: 100%;
  background: var(--ct-surface);
  border-radius: 16px;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease;
}

.film-carte:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.38);
}

.affiche {
  position: relative;
  aspect-ratio: 2 / 3;
  background: #0d0c12;
  overflow: hidden;
}

.affiche img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.affiche-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(20, 18, 26, 0.05) 40%, rgba(20, 18, 26, 0.55) 100%);
  pointer-events: none;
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
  color: var(--ct-muted);
  font-size: 0.8rem;
}

.affiche-manquante ion-icon {
  font-size: 2rem;
  color: var(--ct-dim);
}

.note {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.72rem;
  --padding-start: 6px;
  --padding-end: 8px;
  --padding-top: 4px;
  --padding-bottom: 4px;
  backdrop-filter: blur(6px);
}

.note ion-icon {
  font-size: 0.7rem;
}

.favori-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(20, 18, 26, 0.45);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 1.1rem;
  cursor: pointer;
  transition:
    background 0.15s ease,
    color 0.15s ease,
    transform 0.15s ease;
}

.favori-btn:hover {
  background: rgba(20, 18, 26, 0.7);
  transform: scale(1.04);
}

.favori-btn.actif {
  color: var(--ct-accent);
  background: rgba(20, 18, 26, 0.6);
}

.carte-corps {
  padding: 0.75rem 0.75rem 0.85rem;
}

ion-card-title {
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ct-text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

ion-card-subtitle {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: var(--ct-muted);
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
}
</style>
