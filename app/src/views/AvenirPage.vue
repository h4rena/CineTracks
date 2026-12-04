<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Sorties"
          titre="À venir"
          sous-titre="Suivez les films et séries qui n’ont pas encore débarqué."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
      <div class="bloc-segment">
        <ion-segment :value="filtre" class="segment-principal" @ion-change="changerFiltre">
          <ion-segment-button value="tout"><ion-label>Tout</ion-label></ion-segment-button>
          <ion-segment-button value="films"><ion-label>Films</ion-label></ion-segment-button>
          <ion-segment-button value="series"><ion-label>Séries</ion-label></ion-segment-button>
          <ion-segment-button value="suivis"><ion-label>Suivis</ion-label></ion-segment-button>
        </ion-segment>
      </div>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="rafraichir($event)">
        <ion-refresher-content />
      </ion-refresher>

      <div class="resume">
        <p>{{ suivis.length }} {{ suivis.length > 1 ? 'sorties suivies' : 'sortie suivie' }}</p>
        <span v-if="prochaine" class="prochaine">
          Prochaine : <strong>{{ prochaine.titre }}</strong> · {{ formatDate(prochaine.dateSortie) }}
        </span>
      </div>

      <div v-if="erreurSynchronisation" class="alerte-soft">
        <ion-icon :icon="warningOutline" />
        <span>{{ erreurSynchronisation }}</span>
      </div>

      <MovieList
        :films="liste"
        :chargement="chargement"
        :erreur="erreur"
        :message-vide="messageVide"
        suivre-sortie
        @reessayer="charger"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonToolbar,
} from '@ionic/vue';
import type { RefresherCustomEvent } from '@ionic/vue';
import { warningOutline } from 'ionicons/icons';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
import MovieList from '@/components/MovieList.vue';
import { useSuivis } from '@/composables/useSuivis';
import tmdb from '@/services/tmdb';
import type { Movie } from '@/types/movie';
import type { SuiviMedia } from '@/types/suivi';
import { messageErreur } from '@/utils/erreur';
import { formatDate } from '@/utils/format';

type Filtre = 'tout' | 'films' | 'series' | 'suivis';

const filtre = ref<Filtre>('tout');
const films = ref<Movie[]>([]);
const series = ref<Movie[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const { suivis, erreurSynchronisation } = useSuivis();

const aujourdHui = new Date().toISOString().slice(0, 10);

const catalogue = computed(() => {
  const tous = [...films.value, ...series.value]
    .filter((media) => media.release_date >= aujourdHui)
    .sort((a, b) => a.release_date.localeCompare(b.release_date));
  return tous;
});

const liste = computed<Movie[]>(() => {
  if (filtre.value === 'films') return catalogue.value.filter((media) => media.media_type !== 'serie');
  if (filtre.value === 'series') return catalogue.value.filter((media) => media.media_type === 'serie');
  if (filtre.value === 'suivis') return suivis.value.map(suiviVersMedia);
  return catalogue.value;
});

const prochaine = computed<SuiviMedia | null>(() => {
  const dates = suivis.value
    .filter((suivi) => suivi.dateSortie >= aujourdHui)
    .sort((a, b) => a.dateSortie.localeCompare(b.dateSortie));
  return dates[0] ?? null;
});

const messageVide = computed(() => {
  switch (filtre.value) {
    case 'suivis':
      return 'Aucune sortie suivie pour le moment. Appuyez sur le marque-page d’une affiche pour la suivre.';
    case 'films':
      return 'Aucun film à venir pour le moment.';
    case 'series':
      return 'Aucune série à venir pour le moment.';
    default:
      return 'Aucune sortie à venir pour le moment.';
  }
});

function suiviVersMedia(suivi: SuiviMedia): Movie {
  return {
    id: suivi.id,
    media_type: suivi.mediaType,
    title: suivi.titre,
    overview: '',
    poster_path: suivi.affiche,
    backdrop_path: null,
    release_date: suivi.dateSortie,
    vote_average: 0,
    vote_count: 0,
    genre_ids: [],
  };
}

function changerFiltre(event: CustomEvent): void {
  const valeur = (event.detail as { value?: string }).value;
  if (valeur === 'tout' || valeur === 'films' || valeur === 'series' || valeur === 'suivis') {
    filtre.value = valeur;
  }
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;

  const [resultatFilms, resultatSeries] = await Promise.allSettled([tmdb.getFilmsAVenir(), tmdb.getSeriesAVenir()]);

  films.value = resultatFilms.status === 'fulfilled' ? resultatFilms.value.results : [];
  series.value = resultatSeries.status === 'fulfilled' ? resultatSeries.value.results : [];

  if (resultatFilms.status === 'rejected' && resultatSeries.status === 'rejected') {
    erreur.value = messageErreur(resultatFilms.reason);
  } else if (resultatFilms.status === 'rejected' || resultatSeries.status === 'rejected') {
    erreur.value = 'Une partie des sorties n’a pas pu être chargée.';
  }

  chargement.value = false;
}

async function rafraichir(event: RefresherCustomEvent): Promise<void> {
  await charger();
  event.target.complete();
}

onMounted(charger);
</script>

<style scoped>
.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}

.bloc-segment {
  padding: 0.65rem 1rem 0.4rem;
}

.resume {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.35rem 1rem 0.65rem;
}

.resume p {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ct-gold);
}

.prochaine {
  font-size: 0.75rem;
  color: var(--ct-muted);
}

.prochaine strong {
  color: var(--ct-text);
}

.alerte-soft {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 1rem 0.75rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(242, 184, 75, 0.1);
  border: 1px solid rgba(242, 184, 75, 0.22);
  font-size: 0.78rem;
  color: var(--ct-muted);
}
</style>
