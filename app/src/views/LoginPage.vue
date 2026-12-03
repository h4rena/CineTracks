<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/decouverte" text="Retour" />
        </ion-buttons>
        <ion-title>Connexion</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form @submit.prevent="soumettre">
        <ion-list>
          <ion-item>
            <ion-input
              v-model="email"
              label="E-mail"
              label-placement="stacked"
              type="email"
              autocomplete="email"
              required
            />
          </ion-item>
          <ion-item>
            <ion-input
              v-model="motDePasse"
              label="Mot de passe"
              label-placement="stacked"
              type="password"
              autocomplete="current-password"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </ion-item>
        </ion-list>

        <ion-note v-if="erreur" color="danger" class="message-erreur">{{ erreur }}</ion-note>

        <div class="actions">
          <ion-button type="submit" expand="block" :disabled="occupe">
            {{ occupe ? 'Connexion...' : 'Se connecter' }}
          </ion-button>
          <ion-button fill="clear" expand="block" :disabled="occupe" @click="continuerSansCompte">
            Continuer sans compte
          </ion-button>
          <ion-button fill="clear" expand="block" router-link="/inscription">Créer un compte</ion-button>
        </div>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonInputPasswordToggle,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import { useFirebase } from '@/composables/useFirebase';

const route = useRoute();
const router = useRouter();
const { connecter, connecterAnonymement } = useFirebase();

const email = ref('');
const motDePasse = ref('');
const erreur = ref('');
const occupe = ref(false);

function messageErreur(e: unknown): string {
  const code = (e as { code?: string }).code;
  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/missing-password':
      return 'Saisis ton mot de passe.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie plus tard.';
    case 'auth/network-request-failed':
      return 'Connexion réseau impossible.';
    default:
      return 'La connexion a échoué. Réessaie.';
  }
}

function cibleApresConnexion(): string {
  const redir = route.query.redir;
  return typeof redir === 'string' && redir.startsWith('/') ? redir : '/tabs/bibliotheque';
}

async function seConnecter(action: () => Promise<unknown>): Promise<void> {
  erreur.value = '';
  occupe.value = true;
  try {
    await action();
    await router.replace(cibleApresConnexion());
  } catch (e) {
    erreur.value = messageErreur(e);
  } finally {
    occupe.value = false;
  }
}

function soumettre(): void {
  if (!email.value || !motDePasse.value) {
    erreur.value = 'Renseigne ton e-mail et ton mot de passe.';
    return;
  }
  void seConnecter(() => connecter(email.value.trim(), motDePasse.value));
}

function continuerSansCompte(): void {
  void seConnecter(() => connecterAnonymement());
}
</script>

<style scoped>
.message-erreur {
  display: block;
  margin-top: 0.75rem;
}

.actions {
  margin-top: 1.25rem;
}
</style>
