<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="barre-onglets">
        <ion-tab-button tab="decouverte" href="/tabs/decouverte">
          <ion-icon aria-hidden="true" :icon="compassOutline" />
          <ion-label>Découverte</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="a-venir" href="/tabs/a-venir">
          <ion-icon aria-hidden="true" :icon="calendarOutline" />
          <ion-label>À venir</ion-label>
          <ion-badge v-if="totalSuivis > 0">{{ totalSuivis }}</ion-badge>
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

        <ion-tab-button tab="social" href="/tabs/social">
          <ion-icon aria-hidden="true" :icon="peopleOutline" />
          <ion-label>Social</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBadge, IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { bookmarkOutline, calendarOutline, compassOutline, peopleOutline, searchOutline } from 'ionicons/icons';

import { useBibliotheque } from '@/composables/useBibliotheque';
import { useSuivis } from '@/composables/useSuivis';

const { entrees } = useBibliotheque();
const { total: totalSuivis } = useSuivis();
</script>

<style scoped src="../css/TabsPage.css"></style>