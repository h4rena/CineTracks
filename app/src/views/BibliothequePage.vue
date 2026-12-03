<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Ma liste</ion-title>
        <ion-buttons slot="end">
          <ion-button v-if="estConnecte" title="Se déconnecter" @click="seDeconnecter">
            <ion-icon :icon="logOutOutline" slot="icon-only" />
          </ion-button>
          <ion-button v-else router-link="/connexion" title="Se connecter">
            <ion-icon :icon="personOutline" slot="icon-only" />
          </ion-button>
        </ion-buttons>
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
      <ion-list v-if="estConnecte || !estConfigure" lines="none" class="etat-compte">
        <ion-item v-if="estConnecte">
          <ion-icon :icon="cloudDoneOutline" slot="start" color="success" />
          <ion-label>
            <h3>Bibliothèque synchronisée</h3>
            <p>{{ email }}</p>
          </ion-label>
        </ion-item>
        <ion-item v-else>
          <ion-icon :icon="cloudOfflineOutline" slot="start" color="warning" />
          <ion-label class="ion-text-wrap">
            <h3>Mode local</h3>
            <p>Configurez Firebase pour synchroniser votre liste sur tous vos appareils.</p>
          </ion-label>
        </ion-item>
      </ion-list>

      <ion-item v-if="erreurSynchronisation" lines="none">
        <ion-icon :icon="warningOutline" slot="start" color="warning" />
        <ion-label class="ion-text-wrap">{{ erreurSynchronisation }}</ion-label>
      </ion-item>

      <ion-text v-if="erreurCompte" color="danger">
        <p class="ion-padding-horizontal">{{ erreurCompte }}</p>
      </ion-text>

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
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import {
  checkmarkCircle,
  checkmarkCircleOutline,
  cloudDoneOutline,
  cloudOfflineOutline,
  heart,
  heartOutline,
  logOutOutline,
  personOutline,
  trashOutline,
  warningOutline,
} from 'ionicons/icons';

import RatingStars from '@/components/RatingStars.vue';
import { messageErreurAuth, useAuth } from '@/composables/useAuth';
import { useBibliotheque } from '@/composables/useBibliotheque';
import type { EntreeBibliotheque } from '@/composables/useBibliotheque';
import { estFirebaseConfigure } from '@/services/firebase';
import { urlImage } from '@/services/tmdb';

type Filtre = 'tout' | 'a_voir' | 'vu' | 'favoris';

const router = useRouter();
const { estConnecte, email, deconnexion } = useAuth();
const { entrees, aVoir, vus, favoris, erreurSynchronisation, retirer, definirStatut, noter, basculerFavori } =
  useBibliotheque();
const basculerFavoriEntree = basculerFavori;

const filtre = ref<Filtre>('tout');
const erreurCompte = ref<string | null>(null);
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

async function seDeconnecter(): Promise<void> {
  erreurCompte.value = null;
  try {
    await deconnexion();
    await router.replace('/connexion');
  } catch (e) {
    erreurCompte.value = messageErreurAuth(e);
  }
}
</script>

<style scoped>
.affiche {
  width: 56px;
  height: 84px;
  object-fit: cover;
  margin-right: 0.75rem;
}

.etat-compte h3 {
  font-size: 0.95rem;
}
</style>
