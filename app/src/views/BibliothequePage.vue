<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Ma liste</ion-title>
        <CompteButton />
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment :value="filtre" @ion-change="changerFiltre">
          <ion-segment-button value="tout"><ion-label>Tout</ion-label></ion-segment-button>
          <ion-segment-button value="a_voir"><ion-label>À voir</ion-label></ion-segment-button>
          <ion-segment-button value="vu"><ion-label>Vus</ion-label></ion-segment-button>
          <ion-segment-button value="favoris"><ion-label>Favoris</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="liste.length === 0" class="ion-padding ion-text-center">
        <p>{{ messageVide }}</p>
        <ion-button router-link="/tabs/decouverte">Découvrir des films</ion-button>
      </div>

      <ion-list v-else>
        <ion-item v-for="entree in liste" :key="entree.id" detail :router-link="`/movie/${entree.id}`">
          <img
            v-if="affiche(entree.affiche)"
            :src="affiche(entree.affiche)"
            :alt="entree.titre"
            slot="start"
            class="affiche"
          />

          <ion-label class="ion-text-wrap">
            <h2>{{ entree.titre }}</h2>
            <p>{{ entree.statut === 'vu' ? 'Vu' : 'À voir' }}</p>
            <RatingStars :model-value="entree.note" @click.stop @update:model-value="noter(entree.id, $event)" />
          </ion-label>

          <ion-button slot="end" fill="clear" @click.stop.prevent="basculerFavoriEntree(entree.id)">
            <ion-icon :icon="entree.favori ? heart : heartOutline" slot="icon-only" />
          </ion-button>
          <ion-button slot="end" fill="clear" @click.stop.prevent="changerStatut(entree)">
            <ion-icon :icon="entree.statut === 'vu' ? checkmarkCircle : checkmarkCircleOutline" slot="icon-only" />
          </ion-button>
          <ion-button slot="end" fill="clear" color="danger" @click.stop.prevent="retirer(entree.id)">
            <ion-icon :icon="trashOutline" slot="icon-only" />
          </ion-button>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { checkmarkCircle, checkmarkCircleOutline, heart, heartOutline, trashOutline } from 'ionicons/icons';
import CompteButton from '@/components/CompteButton.vue';
import RatingStars from '@/components/RatingStars.vue';
import { useBibliotheque } from '@/composables/useBibliotheque';
import { urlImage } from '@/services/tmdb';
import type { EntreeBibliotheque } from '@/composables/useBibliotheque';

type Filtre = 'tout' | 'a_voir' | 'vu' | 'favoris';

const filtre = ref<Filtre>('tout');

const { entrees, aVoir, vus, favoris, retirer, definirStatut, noter, basculerFavori } = useBibliotheque();
const basculerFavoriEntree = basculerFavori;

const liste = computed(() => {
  if (filtre.value === 'a_voir') return aVoir.value;
  if (filtre.value === 'vu') return vus.value;
  if (filtre.value === 'favoris') return favoris.value;
  return entrees.value;
});

const messageVide = computed(() => {
  if (filtre.value === 'favoris') return 'Aucun film en favori pour le moment.';
  if (filtre.value === 'vu') return 'Aucun film vu pour le moment.';
  if (filtre.value === 'a_voir') return 'Aucun film à voir pour le moment.';
  return 'Votre liste est vide. Ajoutez-y des films à découvrir.';
});

function changerFiltre(event: CustomEvent): void {
  const valeur = (event.detail as { value?: string }).value;
  if (valeur === 'tout' || valeur === 'a_voir' || valeur === 'vu' || valeur === 'favoris') {
    filtre.value = valeur;
  }
}

function affiche(chemin: string | null): string | undefined {
  return urlImage(chemin, 'w185');
}

function changerStatut(entree: EntreeBibliotheque): void {
  definirStatut(entree.id, entree.statut === 'vu' ? 'a_voir' : 'vu');
}
</script>

<style scoped>
.affiche {
  width: 56px;
  height: 84px;
  object-fit: cover;
  margin-right: 0.75rem;
}
</style>
