<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Recherche</ion-title>
        <CompteButton />
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar v-model="texte" placeholder="Un film, un titre..." :debounce="250" animated />
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <MovieList
        :films="films"
        :chargement="chargement"
        :erreur="erreur"
        :message-vide="messageVide"
        @reessayer="rechercher"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonContent, IonHeader, IonPage, IonSearchbar, IonTitle, IonToolbar } from '@ionic/vue';
import CompteButton from '@/components/CompteButton.vue';
import MovieList from '@/components/MovieList.vue';
import tmdb from '@/services/tmdb';
import { messageErreur } from '@/utils/erreur';
import type { Movie } from '@/types/movie';

const texte = ref('');
const films = ref<Movie[]>([]);
const chargement = ref(false);
const erreur = ref<string | null>(null);
let identifiantRequete = 0;

const messageVide = computed(() =>
  texte.value.trim()
    ? 'Aucun film ne correspond à cette recherche.'
    : 'Saisissez un titre de film pour lancer la recherche.',
);

async function rechercher(): Promise<void> {
  const requete = texte.value.trim();
  const identifiant = ++identifiantRequete;

  films.value = [];
  erreur.value = null;
  chargement.value = requete.length > 0;

  if (!requete) return;

  try {
    const page = await tmdb.rechercher(requete);
    if (identifiant === identifiantRequete) films.value = page.results;
  } catch (e) {
    if (identifiant === identifiantRequete) erreur.value = messageErreur(e);
  } finally {
    if (identifiant === identifiantRequete) chargement.value = false;
  }
}

watch(texte, rechercher);
</script>
