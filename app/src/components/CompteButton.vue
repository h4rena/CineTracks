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

<style scoped>
.compte-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-inline-start: auto;
  margin-inline-end: 0.25rem;
}

.avatar-profil {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--ct-gold-soft);
  border: 1px solid rgba(242, 184, 75, 0.35);
  font-size: 1rem;
  text-decoration: none;
  overflow: hidden;
  transition:
    transform 0.15s ease,
    border-color 0.15s ease;
}

.avatar-profil img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-profil:hover {
  transform: scale(1.05);
  border-color: var(--ct-gold);
}

.btn-deconnexion {
  --color: var(--ct-muted);
  margin: 0;
  min-height: 32px;
}

.btn-auth {
  --border-radius: 999px;
  --padding-start: 0.8rem;
  --padding-end: 0.8rem;
  min-height: 34px;
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
}

.btn-auth-contour {
  --color: var(--ct-text);
  --border-color: rgba(255, 255, 255, 0.18);
  --border-width: 1px;
  --background-hover: rgba(255, 255, 255, 0.06);
  --background-activated: rgba(255, 255, 255, 0.1);
}

.btn-auth-solid {
  --background: var(--ct-gold);
  --background-hover: #f5c45f;
  --background-activated: #e0a93c;
  --color: #14121a;
  --box-shadow: none;
}

@media (max-width: 340px) {
  .btn-auth {
    --padding-start: 0.6rem;
    --padding-end: 0.6rem;
    font-size: 0.72rem;
  }
}
</style>
