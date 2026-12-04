<template>
  <ion-page class="page-auth">
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-auth">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/decouverte" text="Retour" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding contenu-auth">
      <div class="entete">
        <span class="marque">CineTracks</span>
        <h1>Bon retour</h1>
        <p>Connectez-vous pour retrouver votre liste sur tous vos appareils.</p>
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
              autocomplete="current-password"
              required
            >
              <ion-input-password-toggle slot="end" />
            </ion-input>
          </div>

          <ion-text v-if="erreur" color="danger">
            <p class="message">{{ erreur }}</p>
          </ion-text>
          <ion-text v-if="info" color="success">
            <p class="message">{{ info }}</p>
          </ion-text>

          <ion-button
            expand="block"
            type="submit"
            class="btn-auth btn-auth-plein ion-margin-top"
            :disabled="!estConfigure || chargement || chargementGoogle || chargementAnonyme"
          >
            <ion-spinner v-if="chargement" name="dots" />
            <span v-else>Se connecter</span>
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
          :disabled="!estConfigure || envoiReinitialisation"
          @click="motDePasseOublie"
        >
          Mot de passe oublié ?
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
        <p>Pas encore de compte ?</p>
        <ion-button router-link="/inscription" fill="clear" class="btn-auth btn-auth-lien">Créer un compte</ion-button>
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
const { connexion, connexionAvecGoogle, connexionAnonyme, reinitialiserMotDePasse, estConfigure } = useAuth();

const email = ref('');
const motDePasse = ref('');
const erreur = ref<string | null>(null);
const info = ref<string | null>(null);
const chargement = ref(false);
const chargementGoogle = ref(false);
const chargementAnonyme = ref(false);
const envoiReinitialisation = ref(false);

function destination(): string {
  const redirection = route.query.redirection;
  if (typeof redirection === 'string' && redirection.startsWith('/') && !redirection.startsWith('//')) {
    return redirection;
  }
  return '/tabs/bibliotheque';
}

async function soumettre(): Promise<void> {
  erreur.value = null;
  info.value = null;
  chargement.value = true;

  try {
    await connexion(email.value, motDePasse.value);
    await router.replace(destination());
  } catch (e) {
    erreur.value = messageErreurAuth(e);
  } finally {
    chargement.value = false;
  }
}

async function connexionGoogle(): Promise<void> {
  erreur.value = null;
  info.value = null;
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
  info.value = null;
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

async function motDePasseOublie(): Promise<void> {
  erreur.value = null;
  info.value = null;

  if (!email.value.trim()) {
    erreur.value = 'Saisissez votre adresse e-mail pour recevoir le lien de réinitialisation.';
    return;
  }

  envoiReinitialisation.value = true;
  try {
    await reinitialiserMotDePasse(email.value);
    info.value = 'Un e-mail de réinitialisation a été envoyé si ce compte existe.';
  } catch (e) {
    erreur.value = messageErreurAuth(e);
  } finally {
    envoiReinitialisation.value = false;
  }
}
</script>

<style scoped src="../css/ConnexionPage.css"></style>