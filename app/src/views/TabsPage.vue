<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="decouverte" href="/tabs/decouverte">
          <ion-icon aria-hidden="true" :icon="compassOutline" />
          <ion-label>Découverte</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="recherche" href="/tabs/recherche">
          <ion-icon aria-hidden="true" :icon="searchOutline" />
          <ion-label>Recherche</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="bibliotheque" href="/tabs/bibliotheque">
          <ion-icon aria-hidden="true" :icon="bookmarkOutline" />
          <ion-label>Ma liste</ion-label>
          <ion-badge v-if="entrees.length > 0">{{ entrees.length }}</ion-badge>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBadge, IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { bookmarkOutline, compassOutline, searchOutline } from 'ionicons/icons';
import { useBibliotheque } from '@/composables/useBibliotheque';

const { entrees } = useBibliotheque();
</script>
