<template>
  <ion-app>
    <ion-router-outlet />
    <ProfilPublicModal
      :is-open="ouvert"
      :uid="uidSelectionne"
      :profil-initial="profilInitial"
      @fermer="fermer"
    />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';

import ProfilPublicModal from '@/components/ProfilPublicModal.vue';
import { useProfilPublic } from '@/composables/useProfilPublic';

const { ouvert, uidSelectionne, profilInitial, fermer } = useProfilPublic();
</script>
