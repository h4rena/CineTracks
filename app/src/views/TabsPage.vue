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

<style scoped>
.barre-onglets {
  --background: rgba(24, 21, 31, 0.96);
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  height: 64px;
  padding-bottom: var(--ion-safe-area-bottom, 0px);
}

ion-tab-button {
  --color: var(--ct-dim);
  --color-selected: var(--ct-gold);
  --padding-top: 0.45rem;
  --padding-bottom: 0.35rem;
  --padding-start: 0.15rem;
  --padding-end: 0.15rem;
  --ripple-color: transparent;
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.01em;
}

ion-tab-button ion-icon {
  font-size: 1.3rem;
  margin-bottom: 0.1rem;
  transition: transform 0.18s ease;
}

ion-tab-button.tab-selected ion-icon {
  transform: translateY(-1px);
  filter: drop-shadow(0 0 10px rgba(242, 184, 75, 0.45));
}

ion-tab-button ion-badge {
  position: absolute;
  top: 0.35rem;
  right: calc(50% - 1.15rem);
  min-width: 16px;
  height: 16px;
  font-size: 0.62rem;
  padding: 0 4px;
  border-radius: 999px;
  --background: var(--ct-accent);
  --color: #fff;
  box-shadow: 0 0 0 2px rgba(24, 21, 31, 0.95);
}

@media (max-width: 360px) {
  ion-tab-button {
    font-size: 0.6rem;
    --padding-start: 0;
    --padding-end: 0;
  }

  ion-tab-button ion-icon {
    font-size: 1.2rem;
  }
}
</style>
