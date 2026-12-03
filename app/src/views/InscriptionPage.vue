<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/connexion" text="Retour" />
        </ion-buttons>
        <ion-title>Inscription</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="entete ion-text-center">
        <h1>Créer un compte</h1>
        <p>Votre bibliothèque sera sauvegardée et synchronisée entre vos appareils.</p>
      </div>

      <ion-note v-if="!estConfigure" color="warning" class="ion-padding-bottom ion-text-center config">
        Firebase n’est pas configuré. Renseignez les variables <code>VITE_FIREBASE_*</code> dans <code>app/.env</code>,
        puis redémarrez l’application.
      </ion-note>

      <form @submit.prevent="soumettre">
        <ion-list>
          <ion-item>
            <ion-input
              v-model="email"
              type="email"
              label="E-mail"
              label-placement="stacked"
              autocomplete="email"
              inputmode="email"
              required
            />
          </ion-item>
          <ion-item>
            <ion-input
              v-model="motDePasse"
              type="password"
              label="Mot de passe"
              label-placement="stacked"
              autocomplete="new-password"
              helper-text="6 caractères minimum"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </ion-item>
          <ion-item>
            <ion-input
              v-model="confirmation"
              type="password"
              label="Confirmer le mot de passe"
              label-placement="stacked"
              autocomplete="new-password"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </ion-item>
        </ion-list>

        <ion-text v-if="erreur" color="danger">
          <p class="message">{{ erreur }}</p>
        </ion-text>

        <ion-button
          expand="block"
          type="submit"
          class="ion-margin-top"
          :disabled="!estConfigure || chargement || chargementGoogle"
        >
          <ion-spinner v-if="chargement" name="dots" />
          <span v-else>Créer mon compte</span>
        </ion-button>
      </form>

      <div class="separateur"><span>ou</span></div>

      <ion-button
        expand="block"
        fill="outline"
        :disabled="!estConfigure || chargement || chargementGoogle"
        @click="connexionGoogle"
      >
        <ion-spinner v-if="chargementGoogle" name="dots" slot="start" />
        <ion-icon v-else slot="start" :icon="logoGoogle" />
        {{ chargementGoogle ? 'Connexion…' : 'Continuer avec Google' }}
      </ion-button>

      <div class="liens ion-text-center">
        <p>Déjà un compte ?</p>
        <ion-button router-link="/connexion">Se connecter</ion-button>
      </div>

      <ion-button expand="block" fill="outline" router-link="/tabs/decouverte">Continuer sans compte</ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonItem,
  IonList,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { logoGoogle } from 'ionicons/icons';

import { messageErreurAuth, useAuth } from '@/composables/useAuth';

const route = useRoute();
const router = useRouter();
const { inscription, connexionAvecGoogle, estConfigure } = useAuth();

const email = ref('');
const motDePasse = ref('');
const confirmation = ref('');
const erreur = ref<string | null>(null);
const chargement = ref(false);
const chargementGoogle = ref(false);

function destination(): string {
  const redirection = route.query.redirection;
  if (typeof redirection === 'string' && redirection.startsWith('/') && !redirection.startsWith('//')) {
    return redirection;
  }
  return '/tabs/bibliotheque';
}

async function connexionGoogle(): Promise<void> {
  erreur.value = null;
  chargementGoogle.value = true;

  try {
    await connexionAvecGoogle();
    await router.replace(destination());
  } catch (e) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargementGoogle.value = false;
  }
}

async function soumettre(): Promise<void> {
  erreur.value = null;

  if (motDePasse.value !== confirmation.value) {
    erreur.value = 'Les deux mots de passe ne correspondent pas.';
    return;
  }

  if (motDePasse.value.length < 6) {
    erreur.value = 'Le mot de passe doit contenir au moins 6 caractères.';
    return;
  }

  chargement.value = true;
  try {
    await inscription(email.value, motDePasse.value);
    await router.replace(destination());
  } catch (e) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargement.value = false;
  }
}
</script>

<style scoped>
.entete h1 {
  margin-bottom: 0.25rem;
  font-size: 1.8rem;
}

.entete p {
  margin-top: 0;
  color: var(--ion-color-medium);
}

.config {
  display: block;
  margin: 0 auto 1rem;
  max-width: 28rem;
}

.message {
  margin: 0.75rem 0;
}

.separateur {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1.25rem 0;
  color: var(--ion-color-medium);
  font-size: 0.85rem;
}

.separateur::before,
.separateur::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--ion-color-step-200, #e0e0e0);
}

.liens p {
  color: var(--ion-color-medium);
}
</style>
