<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-detail">
        <ion-buttons slot="start">
          <ion-back-button :default-href="retour" text="Retour" />
        </ion-buttons>
        <ion-buttons slot="end" class="actions-detail">
          <BadgeReseau />
          <CompteButton />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="contenu-detail">
      <div v-if="chargement" class="etat-centre">
        <ion-spinner />
      </div>

      <div v-else-if="erreur" class="etat-centre">
        <p>{{ erreur }}</p>
        <ion-button class="btn-primaire" @click="charger">Réessayer</ion-button>
      </div>

      <template v-else-if="film">
        <div class="hero">
          <img v-if="imageFond" :src="imageFond" :alt="film.title" />
          <div class="hero-degrade" />
          <div class="hero-contenu">
            <span class="hero-annee">{{ typeMedia === 'serie' ? 'Série' : 'Film' }} · {{ annee }}</span>
            <h1>{{ film.title }}</h1>
            <p v-if="film.tagline" class="hero-tagline">{{ film.tagline }}</p>
            <div class="hero-meta">
              <span v-if="film.vote_average > 0" class="chip-note">
                <ion-icon :icon="star" /> {{ formatNote(film.vote_average) }}
              </span>
              <span v-if="film.runtime">{{ formatDuree(film.runtime) }}</span>
              <span v-if="typeMedia === 'serie' && film.saisons">{{ formatSaisons(film.saisons, film.episodes) }}</span>
              <span v-if="film.genres.length">{{ film.genres[0].name }}</span>
            </div>
          </div>
        </div>

        <div class="contenu-fiche">
          <section class="bloc">
            <h2 class="page-section-title">Synopsis</h2>
            <p class="synopsis">{{ film.overview || 'Aucune description disponible.' }}</p>
            <div v-if="film.genres.length" class="genres">
              <span v-for="genre in film.genres" :key="genre.id" class="chip-genre">{{ genre.name }}</span>
            </div>
          </section>

          <section class="bloc actions">
            <template v-if="typeMedia === 'serie'">
              <ion-button
                v-if="estSerieAVenir"
                expand="block"
                class="btn-primaire"
                :class="{ 'btn-suivi': estSuivi }"
                @click="basculerSuiviSerie"
              >
                <ion-icon :icon="estSuivi ? bookmark : bookmarkOutline" slot="start" />
                {{ estSuivi ? 'Sortie suivie' : 'Suivre la sortie' }}
              </ion-button>
            </template>

            <template v-else>
              <ion-button expand="block" class="btn-primaire" :disabled="estPresent(id)" @click="ajouterAListe">
                <ion-icon :icon="estPresent(id) ? checkmarkCircleOutline : addOutline" slot="start" />
                {{ estPresent(id) ? 'Dans ma liste' : 'Ajouter à ma liste' }}
              </ion-button>

              <ion-button
                v-if="estAVenir"
                expand="block"
                fill="outline"
                class="btn-secondaire"
                :class="{ 'btn-suivi': estSuiviFilm }"
                @click="basculerSuiviFilm"
              >
                <ion-icon :icon="estSuiviFilm ? bookmark : bookmarkOutline" slot="start" />
                {{ estSuiviFilm ? 'Sortie suivie' : 'Suivre la sortie' }}
              </ion-button>

              <template v-if="entree">
                <div class="grid-actions">
                  <ion-button fill="outline" class="btn-secondaire" @click="basculerStatut">
                    <ion-icon :icon="checkmarkCircle" slot="start" />
                    {{ entree.statut === 'vu' ? 'Marquer à voir' : 'Marquer comme vu' }}
                  </ion-button>
                  <ion-button fill="outline" class="btn-secondaire" @click="basculerFavori">
                    <ion-icon :icon="entree.favori ? heart : heartOutline" slot="start" />
                    {{ entree.favori ? 'Retirer des favoris' : 'Ajouter aux favoris' }}
                  </ion-button>
                </div>

                <div class="bloc-note">
                  <p>Ma note</p>
                  <RatingStars :model-value="entree.note" @update:model-value="noterFilm" />
                </div>

                <ion-button fill="clear" class="btn-lien" router-link="/tabs/bibliotheque">Voir ma liste</ion-button>
              </template>
            </template>

            <ion-button fill="outline" class="btn-secondaire btn-partage" :router-link="lienPartage">
              <ion-icon :icon="shareSocialOutline" slot="start" />
              Partager mon avis
            </ion-button>
          </section>

          <section v-if="similaires.length > 0" class="bloc similaires">
            <h2 class="page-section-title">Titres similaires</h2>
            <MovieList :films="similaires" />
          </section>

          <CommentairesSection :media-type="typeMedia" :media-id="id" :media-titre="film.title" />
        </div>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonToolbar,
} from '@ionic/vue';
import {
  addOutline,
  bookmark,
  bookmarkOutline,
  checkmarkCircle,
  checkmarkCircleOutline,
  heart,
  heartOutline,
  shareSocialOutline,
  star,
} from 'ionicons/icons';

import BadgeReseau from '@/components/BadgeReseau.vue';
import CommentairesSection from '@/components/CommentairesSection.vue';
import CompteButton from '@/components/CompteButton.vue';
import MovieList from '@/components/MovieList.vue';
import RatingStars from '@/components/RatingStars.vue';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useBibliotheque } from '@/composables/useBibliotheque';
import { useSuivis } from '@/composables/useSuivis';
import { estFirebaseConfigure } from '@/services/firebase';
import tmdb, { urlImage } from '@/services/tmdb';
import { messageErreur } from '@/utils/erreur';
import { formatDuree, formatNote } from '@/utils/format';
import type { Movie, MovieDetail, TypeMedia } from '@/types/movie';
import { estConnecte } from '@/composables/useAuth';

const route = useRoute();

const id = computed(() => {
  const parametre = route.params.id;
  return Number(Array.isArray(parametre) ? parametre[0] : parametre);
});
const typeMedia = computed<TypeMedia>(() => (route.meta.typeMedia === 'serie' ? 'serie' : 'film'));
const retour = computed(() => (typeMedia.value === 'serie' ? '/tabs/a-venir' : '/tabs/decouverte'));

const film = ref<MovieDetail | null>(null);
const similaires = ref<Movie[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const { entrees, estPresent, ajouter, definirStatut, noter, basculerFavori: basculerFavoriEntree } = useBibliotheque();
const { estSuivi: estSuiviMedia, basculerSuivi } = useSuivis();
const { exigerConnexion } = useAuthGuard();

const entree = computed(() => entrees.value.find((item) => item.id === id.value));
const imageFond = computed(() => urlImage(film.value?.backdrop_path ?? null, 'w780'));
const annee = computed(() => film.value?.release_date?.slice(0, 4) || 'Date à venir');
const estSuivi = computed(() => estSuiviMedia('serie', id.value));
const estSuiviFilm = computed(() => estSuiviMedia('film', id.value));
const estAVenir = computed(
  () => typeMedia.value === 'film' && (film.value?.release_date ?? '') >= new Date().toISOString().slice(0, 10),
);
const estSerieAVenir = computed(
  () => typeMedia.value === 'serie' && (film.value?.release_date ?? '') >= new Date().toISOString().slice(0, 10),
);
const lienPartage = computed(() => ({
  path: '/tabs/social',
  query: {
    mediaType: typeMedia.value,
    mediaId: String(id.value),
    mediaTitre: film.value?.title ?? '',
    mediaAffiche: film.value?.poster_path ?? '',
  },
}));

function formatSaisons(saisons: number, episodes?: number | null): string {
  const base = `${saisons} ${saisons > 1 ? 'saisons' : 'saison'}`;
  return episodes ? `${base} · ${episodes} épisodes` : base;
}

async function charger(): Promise<void> {
  chargement.value = true;
  erreur.value = null;
  film.value = null;
  similaires.value = [];

  try {
    const [detail, page] = await Promise.all([
      tmdb.getDetail(id.value, typeMedia.value),
      tmdb.getSimilaires(id.value, typeMedia.value),
    ]);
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
  definirStatut(id.value, entree.value.statut === 'vu' ? 'a_voir' : 'vu');
}

async function basculerFavori(): Promise<void> {
  if (!(await exigerConnexion())) return;
  basculerFavoriEntree(id.value);
}

async function noterFilm(note: number | null): Promise<void> {
  if (!(await exigerConnexion())) return;
  noter(id.value, note);
}

async function basculerSuiviSerie(): Promise<void> {
  if (!film.value) return;
  if (estFirebaseConfigure && !estConnecte.value && !(await exigerConnexion())) return;
  basculerSuivi({
    ...film.value,
    media_type: 'serie',
    genre_ids: [],
  });
}

async function basculerSuiviFilm(): Promise<void> {
  if (!film.value) return;
  if (estFirebaseConfigure && !estConnecte.value && !(await exigerConnexion())) return;
  basculerSuivi({
    ...film.value,
    media_type: 'film',
    genre_ids: [],
  });
}

watch(
  () => [route.params.id, route.meta.typeMedia],
  () => {
    void charger();
  },
);

onMounted(charger);
</script>

<style scoped>
.toolbar-detail {
  --background: rgba(20, 18, 26, 0.9);
  --border-color: transparent;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.actions-detail {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.contenu-detail {
  --background: var(--ct-bg);
}

.etat-centre {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 4rem 1.5rem;
  text-align: center;
  color: var(--ct-muted);
}

.etat-centre p {
  margin: 0;
}

.hero {
  position: relative;
  min-height: 310px;
  background: #0d0c12;
  overflow: hidden;
}

.hero img {
  width: 100%;
  height: 330px;
  object-fit: cover;
  opacity: 0.78;
}

.hero-degrade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(20, 18, 26, 0.15) 0%, rgba(20, 18, 26, 0.65) 55%, var(--ct-bg) 100%);
}

.hero-contenu {
  position: absolute;
  bottom: 1.25rem;
  left: 1.15rem;
  right: 1.15rem;
}

.hero-annee {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--ct-gold);
  text-transform: uppercase;
}

.hero-contenu h1 {
  margin: 0.25rem 0 0.35rem;
  font-size: 2rem;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #fff;
  text-shadow: 0 2px 20px rgba(0, 0, 0, 0.5);
}

.hero-tagline {
  margin: 0 0 0.85rem;
  font-size: 0.95rem;
  font-style: italic;
  color: #e2dde6;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
  color: #ddd7e4;
}

.hero-meta > span:not(.chip-note)::before {
  content: '•';
  margin-right: 0.5rem;
  color: var(--ct-dim);
}

.chip-note {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  background: var(--ct-gold-soft);
  color: var(--ct-gold);
  font-weight: 700;
}

.contenu-fiche {
  padding-top: 0.25rem;
  padding-bottom: 2rem;
}

.bloc {
  padding: 1rem 1.15rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.synopsis {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.65;
  color: #d3cdd9;
}

.genres {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.chip-genre {
  padding: 0.35rem 0.7rem;
  border-radius: 999px;
  background: rgba(138, 111, 209, 0.14);
  border: 1px solid rgba(138, 111, 209, 0.25);
  color: #c9b9f5;
  font-size: 0.78rem;
  font-weight: 600;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.btn-primaire {
  --background: var(--ct-gold);
  --color: #14121a;
  --border-radius: 14px;
  --box-shadow: 0 8px 22px rgba(242, 184, 75, 0.16);
}

.btn-primaire.btn-suivi {
  --background: transparent;
  --color: var(--ct-gold);
  --border-color: rgba(242, 184, 75, 0.4);
  --border-width: 1px;
  --border-style: solid;
}

.btn-secondaire.btn-suivi {
  --color: var(--ct-gold);
  --border-color: rgba(242, 184, 75, 0.4);
}

.btn-secondaire {
  --color: var(--ct-text);
  --border-color: var(--ct-border);
  --border-radius: 14px;
  margin: 0;
}

.btn-partage {
  margin-top: 0.15rem;
}

.grid-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.65rem;
}

@media (min-width: 520px) {
  .grid-actions {
    grid-template-columns: 1fr 1fr;
  }
}

.bloc-note {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 0;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
}

.bloc-note p {
  margin: 0;
  font-size: 0.85rem;
  color: var(--ct-muted);
}

.btn-lien {
  --color: var(--ct-gold);
  margin: 0;
}

.similaires {
  border-bottom: 0;
  padding-inline: 0;
}

.similaires .page-section-title {
  padding-inline: 1.15rem;
}
</style>
