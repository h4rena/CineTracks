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

<style scoped>
.page-decouverte ion-header {
  background: transparent;
}

.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}

.bloc-segment {
  padding: 0.65rem 1rem 0.6rem;
}

.section-label {
  margin: 0 0 0.6rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ct-dim);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.segment-principal {
  max-width: 340px;
}

.intro {
  padding: 0.75rem 1rem 0.25rem;
}

.intro h2 {
  margin: 0 0 0.35rem;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--ct-text);
}

.intro-note {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--ct-muted);
  max-width: 38ch;
}
</style>
