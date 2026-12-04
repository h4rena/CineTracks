<template>
  <ion-page class="page-auth">
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-auth">
        <ion-buttons slot="start">
          <ion-back-button default-href="/connexion" text="Retour" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding contenu-auth">
      <div class="entete">
        <span class="marque">CineTracks</span>
        <h1>Créer un compte</h1>
        <p>Votre bibliothèque sera sauvegardée et synchronisée entre vos appareils.</p>
      </div>

      <ion-note v-if="!estConfigure" color="warning" class="config">
        Firebase n’est pas configuré. Renseignez les variables <code>VITE_FIREBASE_*</code> dans <code>app/.env</code>,
        puis redémarrez l’application.
      </ion-note>

      <div class="carte-form">
        <form @submit.prevent="soumettre">
          <div class="champ">
            <ion-input
              v-model="email"
              type="email"
              label="E-mail"
              label-placement="stacked"
              autocomplete="email"
              inputmode="email"
              required
            />
          </div>
          <div class="champ">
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
          </div>
          <div class="champ">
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
          </div>

          <ion-text v-if="erreur" color="danger">
            <p class="message">{{ erreur }}</p>
          </ion-text>

          <ion-button
            expand="block"
            type="submit"
            class="btn-auth btn-auth-plein ion-margin-top"
            :disabled="!estConfigure || chargement || chargementGoogle || chargementAnonyme"
          >
            <ion-spinner v-if="chargement" name="dots" />
            <span v-else>Créer mon compte</span>
          </ion-button>
        </form>

        <div class="separateur"><span>ou</span></div>

        <ion-button
          expand="block"
          fill="outline"
          class="btn-auth btn-auth-contour"
          :disabled="!estConfigure || chargement || chargementGoogle || chargementAnonyme"
          @click="connexionGoogle"
        >
          <ion-spinner v-if="chargementGoogle" name="dots" slot="start" />
          <ion-icon v-else slot="start" :icon="logoGoogle" />
          {{ chargementGoogle ? 'Connexion…' : 'Continuer avec Google' }}
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          class="btn-auth btn-auth-lien"
          :disabled="!estConfigure || chargement || chargementGoogle || chargementAnonyme"
          @click="continuerAnonyme"
        >
          <ion-spinner v-if="chargementAnonyme" name="dots" slot="start" />
          Continuer en mode anonyme
        </ion-button>
      </div>

      <div class="liens">
        <p>Déjà un compte ?</p>
        <ion-button router-link="/connexion" fill="clear" class="btn-auth btn-auth-lien">Se connecter</ion-button>
      </div>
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
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonToolbar,
} from '@ionic/vue';
import { logoGoogle } from 'ionicons/icons';

import { messageErreurAuth, useAuth } from '@/composables/useAuth';

const route = useRoute();
const router = useRouter();
const { inscription, connexionAvecGoogle, connexionAnonyme, estConfigure } = useAuth();

const email = ref('');
const motDePasse = ref('');
const confirmation = ref('');
const erreur = ref<string | null>(null);
const chargement = ref(false);
const chargementGoogle = ref(false);
const chargementAnonyme = ref(false);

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

async function continuerAnonyme(): Promise<void> {
  erreur.value = null;
  chargementAnonyme.value = true;
  try {
    await connexionAnonyme();
    await router.replace(destination());
  } catch (e) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargementAnonyme.value = false;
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

<style scoped src="../css/InscriptionPage.css"></style>