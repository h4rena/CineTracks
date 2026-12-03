<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>CineTracks</ion-title>
        <CompteButton />
      </ion-toolbar>
      <ion-toolbar>
        <ion-segment :value="onglet" @ion-change="changerOnglet">
          <ion-segment-button value="populaires">
            <ion-label>Populaires</ion-label>
          </ion-segment-button>
          <ion-segment-button value="tendances">
            <ion-label>Tendances</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="rafraichir($event)">
        <ion-refresher-content />
      </ion-refresher>

      <MovieList
        :films="films"
        :chargement="chargement"
        :erreur="erreur"
        message-vide="Aucun film à afficher pour le moment."
        @reessayer="charger"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import CompteButton from '@/components/CompteButton.vue';
import MovieList from '@/components/MovieList.vue';
import tmdb from '@/services/tmdb';
import { messageErreur } from '@/utils/erreur';
import type { Movie } from '@/types/movie';

type Onglet = 'populaires' | 'tendances';

const onglet = ref<Onglet>('populaires');
const films = ref<Movie[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

function changerOnglet(event: CustomEvent): void {
  const valeur = (event.detail as { value?: string }).value;
  if (valeur === 'populaires' || valeur === 'tendances') {
    onglet.value = valeur;
    void charger();
  }
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  try {
    const page = onglet.value === 'populaires' ? await tmdb.getPopulaires() : await tmdb.getTendances();
    films.value = page.results;
  } catch (e) {
    erreur.value = messageErreur(e);
    films.value = [];
  } finally {
    chargement.value = false;
  }
}

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  event.target.complete();
}

onMounted(charger);
</script>
