<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/login" text="Retour" />
        </ion-buttons>
        <ion-title>Inscription</ion-title>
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
              label="Mot de passe (6 caractères minimum)"
              label-placement="stacked"
              type="password"
              autocomplete="new-password"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </ion-item>
          <ion-item>
            <ion-input
              v-model="confirmation"
              label="Confirmer le mot de passe"
              label-placement="stacked"
              type="password"
              autocomplete="new-password"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </ion-item>
        </ion-list>

        <ion-note v-if="erreur" color="danger" class="message-erreur">{{ erreur }}</ion-note>

        <div class="actions">
          <ion-button type="submit" expand="block" :disabled="occupe">
            {{ occupe ? 'Création...' : 'Créer mon compte' }}
          </ion-button>
          <ion-button fill="clear" expand="block" router-link="/login">Déjà un compte ? Connexion</ion-button>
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
const { inscrire } = useFirebase();

const email = ref('');
const motDePasse = ref('');
const confirmation = ref('');
const erreur = ref('');
const occupe = ref(false);

function messageErreur(e: unknown): string {
  const code = (e as { code?: string }).code;
  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse.';
    case 'auth/weak-password':
      return 'Mot de passe trop faible (6 caractères minimum).';
    case 'auth/network-request-failed':
      return 'Connexion réseau impossible.';
    default:
      return "L'inscription a échoué. Réessaie.";
  }
}

async function soumettre(): Promise<void> {
  erreur.value = '';

  if (!email.value || !motDePasse.value || !confirmation.value) {
    erreur.value = 'Remplis tous les champs.';
    return;
  }
  if (motDePasse.value.length < 6) {
    erreur.value = 'Le mot de passe doit contenir au moins 6 caractères.';
    return;
  }
  if (motDePasse.value !== confirmation.value) {
    erreur.value = 'Les mots de passe ne correspondent pas.';
    return;
  }

  occupe.value = true;
  try {
    await inscrire(email.value.trim(), motDePasse.value);
    const redir = route.query.redir;
    await router.replace(typeof redir === 'string' && redir.startsWith('/') ? redir : '/tabs/bibliotheque');
  } catch (e) {
    erreur.value = messageErreur(e);
  } finally {
    occupe.value = false;
  }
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
