<template>
  <ion-buttons slot="end" class="compte-actions">
    <template v-if="estConnecte">
      <router-link to="/tabs/profil" class="avatar-profil" :aria-label="`Profil de ${profilAffiche.pseudo}`">
        <img v-if="profilAffiche.avatarPhoto" :src="profilAffiche.avatarPhoto" alt="" aria-hidden="true" />
        <span v-else aria-hidden="true">{{ profilAffiche.avatar }}</span>
      </router-link>
      <ion-button
        fill="clear"
        size="small"
        class="btn-deconnexion"
        title="Se déconnecter"
        @click="deconnecterEtRevenir"
      >
        <ion-icon :icon="logOutOutline" slot="icon-only" />
      </ion-button>
    </template>
    <template v-else>
      <ion-button fill="outline" size="small" class="btn-auth btn-auth-contour" router-link="/connexion">
        Se connecter
      </ion-button>
      <ion-button size="small" class="btn-auth btn-auth-solid" router-link="/inscription">S’inscrire</ion-button>
    </template>
  </ion-buttons>
</template>

<script setup lang="ts">
import { IonButton, IonButtons, IonIcon } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';

import { useAuth } from '@/composables/useAuth';
import { useProfil } from '@/composables/useProfil';

const router = useRouter();
const { estConnecte, deconnexion } = useAuth();
const { profilAffiche } = useProfil();

async function deconnecterEtRevenir(): Promise<void> {
  await deconnexion();
  await router.replace('/tabs/decouverte');
}
</script>

<style scoped src="../css/CompteButton.css"></style>