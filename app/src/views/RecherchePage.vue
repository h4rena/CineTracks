<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Catalogue"
          titre="Recherche"
          sous-titre="Trouvez un film ou une série et gardez-le sous la main."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
      <ion-toolbar class="toolbar-recherche">
        <ion-searchbar v-model="texte" placeholder="Un film, une série, un titre…" :debounce="250" />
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
import { IonContent, IonHeader, IonPage, IonSearchbar, IonToolbar } from '@ionic/vue';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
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
    ? 'Aucun film ou série ne correspond à cette recherche.'
    : 'Saisissez un titre pour lancer la recherche.',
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

<style scoped>
.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}

.toolbar-recherche {
  --background: transparent;
  --border-color: transparent;
  padding: 0.25rem 0 0.4rem;
}
</style>
