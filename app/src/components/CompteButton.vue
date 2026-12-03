<template>
  <ion-buttons slot="end">
    <template v-if="estConnecte">
      <ion-button fill="clear" size="small" @click="deconnecterEtRevenir">Déconnexion</ion-button>
    </template>
    <template v-else>
      <ion-button fill="clear" size="small" router-link="/login">Sign in</ion-button>
      <ion-button fill="clear" size="small" router-link="/inscription">Sign up</ion-button>
    </template>
  </ion-buttons>
</template>

<script setup lang="ts">
import { IonButton, IonButtons } from '@ionic/vue';
import { useRouter } from 'vue-router';

import { useFirebase } from '@/composables/useFirebase';

const router = useRouter();
const { estConnecte, deconnecter } = useFirebase();

async function deconnecterEtRevenir(): Promise<void> {
  await deconnecter();
  await router.replace('/tabs/decouverte');
}
</script>
