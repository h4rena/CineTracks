<template>
  <ion-page class="page-decouverte">
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Découverte"
          titre="Trouvez votre prochain film"
          sous-titre="Populaires, tendances et pépites à garder dans votre liste."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
      <div class="bloc-segment">
        <p class="section-label">Explorer</p>
        <ion-segment :value="onglet" class="segment-principal" @ion-change="changerOnglet">
          <ion-segment-button value="populaires">
            <ion-label>Populaires</ion-label>
          </ion-segment-button>
          <ion-segment-button value="tendances">
            <ion-label>Tendances</ion-label>
          </ion-segment-button>
        </ion-segment>
      </div>
    </ion-header>

    <ion-content class="contenu-principal">
      <ion-refresher slot="fixed" @ion-refresh="rafraichir($event)">
        <ion-refresher-content />
      </ion-refresher>

      <div class="intro">
        <h2>{{ onglet === 'populaires' ? 'Les plus populaires' : 'Tendances actuelles' }}</h2>
        <p class="intro-note">
          {{
            onglet === 'populaires'
              ? 'Une sélection des films les plus vus.'
              : 'Ce que tout le monde regarde en ce moment.'
          }}
        </p>
      </div>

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
  IonToolbar,
} from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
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

<style scoped src="../css/DecouvertePage.css"></style>