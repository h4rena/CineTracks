<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/decouverte" text="Retour" />
        </ion-buttons>
        <ion-title>Détail du film</ion-title>
        <CompteButton />
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="chargement" class="ion-text-center ion-padding">
        <ion-spinner />
      </div>

      <div v-else-if="erreur" class="ion-padding">
        <ion-text color="danger">
          <p>{{ erreur }}</p>
        </ion-text>
        <ion-button expand="block" @click="charger">Réessayer</ion-button>
      </div>

      <template v-else-if="film">
        <div class="hero">
          <img v-if="imageFond" :src="imageFond" :alt="film.title" />
          <div class="hero-contenu">
            <h1>{{ film.title }}</h1>
            <p v-if="film.tagline">{{ film.tagline }}</p>
          </div>
        </div>

        <ion-list class="details">
          <ion-item>
            <ion-label>
              <h2>{{ film.title }}</h2>
              <p>{{ film.release_date.slice(0, 4) }} · {{ formatDuree(film.runtime) }}</p>
            </ion-label>
            <ion-text slot="end" color="secondary">
              {{ film.vote_average > 0 ? `${formatNote(film.vote_average)} ★` : '—' }}
            </ion-text>
          </ion-item>

          <ion-item>
            <ion-label class="ion-text-wrap">
              <p>{{ film.overview || 'Aucune description disponible.' }}</p>
            </ion-label>
          </ion-item>

          <ion-item v-if="film.genres.length > 0">
            <ion-label class="ion-text-wrap">
              <ion-text color="primary">
                <strong>{{ film.genres.map((genre) => genre.name).join(' · ') }}</strong>
              </ion-text>
            </ion-label>
          </ion-item>
        </ion-list>

        <div class="actions ion-padding">
          <ion-button expand="block" :disabled="estPresent(film.id)" @click="ajouterAListe">
            {{ estPresent(film.id) ? 'Dans ma liste' : 'Ajouter à ma liste' }}
          </ion-button>

          <template v-if="entree">
            <ion-button expand="block" fill="outline" @click="basculerStatut">
              {{ entree.statut === 'vu' ? 'Marquer à voir' : 'Marquer comme vu' }}
            </ion-button>
            <ion-button expand="block" fill="clear" @click="basculerFavori">
              <ion-icon :icon="entree.favori ? heart : heartOutline" slot="start" />
              {{ entree.favori ? 'Retirer des favoris' : 'Ajouter aux favoris' }}
            </ion-button>

            <p class="ion-text-center">Ma note</p>
            <RatingStars :model-value="entree.note" @update:model-value="noterFilm" />

            <ion-button expand="block" fill="outline" router-link="/tabs/bibliotheque">Voir ma liste</ion-button>
          </template>
        </div>

        <section v-if="similaires.length > 0" class="similaires">
          <h2 class="ion-padding-start">Films similaires</h2>
          <MovieList :films="similaires" />
        </section>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { heart, heartOutline } from 'ionicons/icons';
import CompteButton from '@/components/CompteButton.vue';
import MovieList from '@/components/MovieList.vue';
import RatingStars from '@/components/RatingStars.vue';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useBibliotheque } from '@/composables/useBibliotheque';
import tmdb, { urlImage } from '@/services/tmdb';
import { messageErreur } from '@/utils/erreur';
import { formatDuree, formatNote } from '@/utils/format';
import type { Movie, MovieDetail } from '@/types/movie';

const route = useRoute();
const parametre = route.params.id;
const id = Number(Array.isArray(parametre) ? parametre[0] : parametre);

const film = ref<MovieDetail | null>(null);
const similaires = ref<Movie[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const { entrees, estPresent, ajouter, definirStatut, noter, basculerFavori: basculerFavoriEntree } = useBibliotheque();
const { exigerConnexion } = useAuthGuard();
const entree = computed(() => entrees.value.find((item) => item.id === id));
const imageFond = computed(() => urlImage(film.value?.backdrop_path ?? null, 'w780'));

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;
  film.value = null;
  similaires.value = [];

  try {
    const [detail, page] = await Promise.all([tmdb.getDetail(id), tmdb.getSimilaires(id)]);
    film.value = detail;
    similaires.value = page.results.slice(0, 6);
  } catch (e) {
    erreur.value = messageErreur(e);
  } finally {
    chargement.value = false;
  }
}

async function ajouterAListe(): Promise<void> {
  if (!film.value || !(await exigerConnexion())) return;

  ajouter(film.value);
}

async function basculerStatut(): Promise<void> {
  if (!entree.value || !(await exigerConnexion())) return;

  definirStatut(id, entree.value.statut === 'vu' ? 'a_voir' : 'vu');
}

async function basculerFavori(): Promise<void> {
  if (!(await exigerConnexion())) return;

  basculerFavoriEntree(id);
}

async function noterFilm(note: number | null): Promise<void> {
  if (!(await exigerConnexion())) return;

  noter(id, note);
}

onMounted(charger);
</script>

<style scoped>
.hero {
  position: relative;
  min-height: 220px;
  background: #000;
}

.hero img {
  width: 100%;
  height: 260px;
  object-fit: cover;
  opacity: 0.65;
}

.hero-contenu {
  position: absolute;
  bottom: 1rem;
  left: 1rem;
  right: 1rem;
}

.hero-contenu h1 {
  margin: 0;
  font-size: 1.6rem;
}

.similaires h2 {
  font-size: 1.1rem;
}
</style>
