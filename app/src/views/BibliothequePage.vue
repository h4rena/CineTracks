<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Collection"
          titre="Ma liste"
          sous-titre="Vos films à voir, vus et favoris, au même endroit."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
      <div class="bloc-segment">
        <ion-segment :value="filtre" class="segment-principal" @ion-change="changerFiltre">
          <ion-segment-button value="tout"><ion-label>Tout</ion-label></ion-segment-button>
          <ion-segment-button value="a_voir"><ion-label>À voir</ion-label></ion-segment-button>
          <ion-segment-button value="vu"><ion-label>Vus</ion-label></ion-segment-button>
          <ion-segment-button value="favoris"><ion-label>Favoris</ion-label></ion-segment-button>
        </ion-segment>
      </div>
    </ion-header>

    <ion-content>
      <ion-list v-if="estConnecte || !estConfigure" lines="none" class="etat-compte">
        <ion-item v-if="estConnecte" class="carte-info">
          <ion-icon :icon="cloudDoneOutline" slot="start" class="icone-statut icone-ok" />
          <ion-label>
            <h3>Synchronisé</h3>
            <p>{{ email }}</p>
          </ion-label>
        </ion-item>
        <ion-item v-else class="carte-info">
          <ion-icon :icon="cloudOfflineOutline" slot="start" class="icone-statut icone-warn" />
          <ion-label class="ion-text-wrap">
            <h3>Mode local</h3>
            <p>Configure Firebase pour synchroniser ta liste.</p>
          </ion-label>
        </ion-item>
      </ion-list>

      <div v-if="erreurSynchronisation" class="alerte-soft">
        <ion-icon :icon="warningOutline" />
        <span>{{ erreurSynchronisation }}</span>
      </div>

      <div v-if="liste.length === 0" class="ct-empty">
        <p>{{ messageVide }}</p>
        <ion-button class="btn-primaire" router-link="/tabs/decouverte">Découvrir des films</ion-button>
      </div>

      <ion-list v-else class="liste-films" lines="none">
        <ion-item
          v-for="entree in liste"
          :key="entree.id"
          button
          detail
          class="item-film"
          :router-link="`/movie/${entree.id}`"
        >
          <img v-if="affiche(entree.affiche)" :src="affiche(entree.affiche)" :alt="entree.titre" class="affiche" />
          <div v-else class="affiche affiche-vide"><ion-icon :icon="filmOutline" /></div>

          <ion-label class="ion-text-wrap label-film">
            <h2>{{ entree.titre }}</h2>
            <p class="statut">{{ entree.statut === 'vu' ? 'Vu' : 'À voir' }}</p>
            <RatingStars :model-value="entree.note" @click.stop @update:model-value="noter(entree.id, $event)" />
          </ion-label>

          <div class="actions" slot="end">
            <ion-button fill="clear" class="btn-action" @click.stop.prevent="basculerFavoriEntree(entree.id)">
              <ion-icon :icon="entree.favori ? heart : heartOutline" slot="icon-only" />
            </ion-button>
            <ion-button fill="clear" class="btn-action" @click.stop.prevent="changerStatut(entree)">
              <ion-icon :icon="entree.statut === 'vu' ? checkmarkCircle : checkmarkCircleOutline" slot="icon-only" />
            </ion-button>
            <ion-button fill="clear" class="btn-action btn-action-danger" @click.stop.prevent="retirer(entree.id)">
              <ion-icon :icon="trashOutline" slot="icon-only" />
            </ion-button>
          </div>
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
  IonToolbar,
} from '@ionic/vue';
import {
  checkmarkCircle,
  checkmarkCircleOutline,
  cloudDoneOutline,
  cloudOfflineOutline,
  filmOutline,
  heart,
  heartOutline,
  trashOutline,
  warningOutline,
} from 'ionicons/icons';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
import RatingStars from '@/components/RatingStars.vue';
import { useAuth } from '@/composables/useAuth';
import { useBibliotheque } from '@/composables/useBibliotheque';
import type { EntreeBibliotheque } from '@/composables/useBibliotheque';
import { estFirebaseConfigure } from '@/services/firebase';
import { urlImage } from '@/services/tmdb';

type Filtre = 'tout' | 'a_voir' | 'vu' | 'favoris';

const { estConnecte, email } = useAuth();
const { entrees, aVoir, vus, favoris, erreurSynchronisation, retirer, definirStatut, noter, basculerFavori } =
  useBibliotheque();
const basculerFavoriEntree = basculerFavori;

const filtre = ref<Filtre>('tout');
const estConfigure = estFirebaseConfigure;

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
  return 'Ta liste est vide. Ajoute-y des films à découvrir.';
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

<style scoped src="../css/BibliothequePage.css"></style>