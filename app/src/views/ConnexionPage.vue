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
            :disabled="!estConfigure || chargement || chargementGoogle"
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
          :disabled="!estConfigure || chargement || chargementGoogle"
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
      </div>

      <div class="liens">
        <p>Pas encore de compte ?</p>
        <ion-button router-link="/inscription" fill="clear" class="btn-auth btn-auth-lien">Créer un compte</ion-button>
      </div>

      <ion-button expand="block" fill="clear" class="btn-auth btn-auth-lien sans-compte" router-link="/tabs/decouverte">
        Continuer sans compte
      </ion-button>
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
const { connexion, connexionAvecGoogle, reinitialiserMotDePasse, estConfigure } = useAuth();

const email = ref('');
const motDePasse = ref('');
const erreur = ref<string | null>(null);
const info = ref<string | null>(null);
const chargement = ref(false);
const chargementGoogle = ref(false);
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

<style scoped>
.page-auth ion-header {
  background: transparent;
}

.toolbar-auth {
  --background: transparent;
  --border-color: transparent;
}

.contenu-auth {
  --background:
    radial-gradient(120% 80% at 50% -10%, rgba(138, 111, 209, 0.18) 0%, transparent 55%),
    linear-gradient(180deg, #181520 0%, var(--ct-bg) 100%);
}

.entete {
  max-width: 30rem;
  margin: 0.5rem auto 1.5rem;
  text-align: center;
}

.marque {
  display: inline-block;
  margin-bottom: 0.85rem;
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ct-gold);
}

.entete h1 {
  margin: 0 0 0.45rem;
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--ct-text);
}

.entete p {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.55;
  color: var(--ct-muted);
}

.config {
  display: block;
  max-width: 30rem;
  margin: 0 auto 1rem;
  padding: 0.75rem 0.9rem;
  border-radius: var(--ct-radius-sm);
  background: var(--ct-gold-soft);
  border: 1px solid rgba(242, 184, 75, 0.25);
  color: #f0d59b;
  font-size: 0.82rem;
  line-height: 1.5;
}

.config code {
  font-size: 0.78rem;
}

.carte-form {
  max-width: 30rem;
  margin: 0 auto;
  padding: 1.15rem;
  border-radius: var(--ct-radius);
  background: rgba(31, 28, 39, 0.72);
  border: 1px solid var(--ct-border);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.champ {
  margin-bottom: 0.75rem;
  padding: 0.15rem 0.6rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--ct-border);
}

.champ:focus-within {
  border-color: rgba(242, 184, 75, 0.55);
  box-shadow: 0 0 0 3px rgba(242, 184, 75, 0.12);
}

.champ ion-input {
  --padding-start: 0;
  --padding-end: 0;
  font-size: 0.95rem;
}

.message {
  margin: 0.6rem 0 0;
  font-size: 0.85rem;
  line-height: 1.45;
}

.btn-auth {
  --border-radius: 14px;
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}

.btn-auth-plein {
  --background: var(--ct-gold);
  --background-hover: #f5c45f;
  --color: #14121a;
  --box-shadow: 0 10px 26px rgba(242, 184, 75, 0.2);
  min-height: 46px;
}

.btn-auth-contour {
  --color: var(--ct-text);
  --border-color: rgba(255, 255, 255, 0.14);
  --border-width: 1px;
  --background-hover: rgba(255, 255, 255, 0.04);
  min-height: 46px;
}

.btn-auth-lien {
  --color: var(--ct-muted);
  font-size: 0.83rem;
  font-weight: 500;
  text-transform: none;
}

.separateur {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1.1rem 0;
  color: var(--ct-dim);
  font-size: 0.78rem;
}

.separateur::before,
.separateur::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
}

.liens {
  max-width: 30rem;
  margin: 1.5rem auto 0;
  text-align: center;
}

.liens p {
  margin: 0 0 0.15rem;
  font-size: 0.87rem;
  color: var(--ct-muted);
}

.sans-compte {
  display: block;
  max-width: 30rem;
  margin: 0.25rem auto 0;
}
</style>
