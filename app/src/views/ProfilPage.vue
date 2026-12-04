<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Compte"
          titre="Mon profil"
          sous-titre="Personnalisez votre identité de cinéphile et retrouvez vos statistiques."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="!estConnecte" class="bandeau-local">
        <ion-icon :icon="cloudOfflineOutline" />
        <span>Profil local — connectez-vous pour le synchroniser et rejoindre la communauté.</span>
        <ion-button size="small" fill="outline" class="btn-contour" router-link="/connexion">Se connecter</ion-button>
      </div>

      <section class="carte-profil">
        <div class="avatar-geant">
          <img v-if="photoAffichee" :src="photoAffichee" :alt="`Photo de profil de ${profilAffiche.pseudo}`" />
          <span v-else>{{ avatarAffiche }}</span>
        </div>
        <div class="identite">
          <h2>{{ profilAffiche.pseudo }}</h2>
          <p class="genre" v-if="profilAffiche.genrePrefere">
            <ion-icon :icon="sparklesOutline" />
            {{ profilAffiche.genrePrefere }}
          </p>
          <p class="bio">{{ profilAffiche.bio || 'Ajoutez une bio pour parler de vos goûts cinéma.' }}</p>
        </div>
        <ion-button fill="outline" size="small" class="btn-modifier" @click="basculerEdition">
          <ion-icon :icon="edition ? closeOutline : createOutline" slot="start" />
          {{ edition ? 'Annuler' : 'Modifier' }}
        </ion-button>
      </section>

      <section class="statistiques">
        <div class="stat">
          <strong>{{ entrees.length }}</strong>
          <span>Films</span>
        </div>
        <div class="stat">
          <strong>{{ aVoir.length }}</strong>
          <span>À voir</span>
        </div>
        <div class="stat">
          <strong>{{ vus.length }}</strong>
          <span>Vus</span>
        </div>
        <div class="stat">
          <strong>{{ favoris.length }}</strong>
          <span>Favoris</span>
        </div>
        <div class="stat">
          <strong>{{ totalSuivis }}</strong>
          <span>Suivis</span>
        </div>
      </section>

      <p v-if="erreurSynchronisation" class="alerte-soft">
        <ion-icon :icon="warningOutline" />
        {{ erreurSynchronisation }}
      </p>

      <section v-if="edition" class="formulaire">
        <h3>Modifier mon profil</h3>

        <div class="champ">
          <span class="label">Photo de profil</span>
          <div class="photo-editeur">
            <div class="apercu-photo">
              <img v-if="avatarPhotoChoisi" :src="avatarPhotoChoisi" alt="Aperçu de la photo de profil" />
              <span v-else>{{ avatarChoisi }}</span>
            </div>
            <div class="actions-photo">
              <label for="photo-profil" class="btn-photo">
                <ion-icon :icon="cameraOutline" />
                Changer la photo
              </label>
              <input
                id="photo-profil"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="champ-photo"
                @change="choisirPhoto"
              />
              <ion-button
                v-if="avatarPhotoChoisi"
                fill="clear"
                size="small"
                class="btn-retirer-photo"
                @click="retirerPhoto"
              >
                <ion-icon :icon="trashOutline" slot="start" />
                Retirer la photo
              </ion-button>
              <span class="aide-photo">JPG, PNG ou WebP · 10 Mo max</span>
            </div>
          </div>
        </div>

        <div class="champ">
          <label for="profil-pseudo">Pseudo</label>
          <ion-input id="profil-pseudo" v-model="pseudo" :maxlength="32" placeholder="Votre pseudo" class="champ-ion" />
        </div>

        <div class="champ">
          <label for="profil-bio">Bio</label>
          <ion-textarea
            id="profil-bio"
            v-model="bio"
            :auto-grow="true"
            :maxlength="160"
            :rows="3"
            placeholder="Parlez de vos goûts cinéma..."
            class="champ-ion"
          />
          <span class="compteur">{{ bio.length }}/160</span>
        </div>

        <div class="champ">
          <span class="label">Ou choisissez un avatar</span>
          <div class="avatars">
            <button
              v-for="avatar in avatars"
              :key="avatar"
              type="button"
              class="choix-avatar"
              :class="{ actif: avatar === avatarChoisi }"
              :aria-label="`Choisir l’avatar ${avatar}`"
              @click="avatarChoisi = avatar"
            >
              {{ avatar }}
            </button>
          </div>
        </div>

        <div class="champ">
          <label for="profil-genre">Genre préféré</label>
          <ion-select
            id="profil-genre"
            v-model="genrePrefere"
            interface="popover"
            placeholder="Choisir un genre"
            class="champ-ion"
          >
            <ion-select-option v-for="genre in genres" :key="genre" :value="genre">
              {{ genre }}
            </ion-select-option>
          </ion-select>
        </div>

        <ion-button expand="block" class="btn-primaire" :disabled="enregistrement" @click="sauvegarder">
          <ion-spinner v-if="enregistrement" name="dots" slot="start" />
          <ion-icon v-else :icon="checkmarkCircleOutline" slot="start" />
          Enregistrer mon profil
        </ion-button>

        <p v-if="message" class="message-succes">{{ message }}</p>
      </section>

      <section class="raccourcis">
        <router-link to="/tabs/social" class="raccourci">
          <span class="icone-raccourci violet"><ion-icon :icon="peopleOutline" /></span>
          <span class="texte-raccourci">
            <strong>Communauté</strong>
            <span>Suivez des cinéphiles et partagez vos avis.</span>
          </span>
          <ion-icon :icon="chevronForwardOutline" class="chevron" />
        </router-link>

        <router-link to="/tabs/bibliotheque" class="raccourci">
          <span class="icone-raccourci dore"><ion-icon :icon="bookmarkOutline" /></span>
          <span class="texte-raccourci">
            <strong>Ma liste</strong>
            <span>Retrouvez vos films à voir, vus et favoris.</span>
          </span>
          <ion-icon :icon="chevronForwardOutline" class="chevron" />
        </router-link>
      </section>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  IonToolbar,
} from '@ionic/vue';
import {
  bookmarkOutline,
  cameraOutline,
  checkmarkCircleOutline,
  chevronForwardOutline,
  closeOutline,
  cloudOfflineOutline,
  createOutline,
  peopleOutline,
  sparklesOutline,
  trashOutline,
  warningOutline,
} from 'ionicons/icons';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
import { estConnecte } from '@/composables/useAuth';
import { useBibliotheque } from '@/composables/useBibliotheque';
import { useProfil } from '@/composables/useProfil';
import { useSuivis } from '@/composables/useSuivis';
import { AVATARS_PROFIL, GENRES_PREFERES } from '@/types/profil';
import { preparerPhotoProfil } from '@/utils/avatar';

const { entrees, aVoir, vus, favoris } = useBibliotheque();
const { total: totalSuivis } = useSuivis();
const { profilAffiche, erreurSynchronisation, enregistrer } = useProfil();

const avatars = AVATARS_PROFIL;
const genres = GENRES_PREFERES;

const edition = ref(false);
const pseudo = ref(profilAffiche.value.pseudo);
const bio = ref(profilAffiche.value.bio);
const avatarChoisi = ref(profilAffiche.value.avatar);
const avatarPhotoChoisi = ref<string | null>(profilAffiche.value.avatarPhoto);
const genrePrefere = ref(profilAffiche.value.genrePrefere);
const enregistrement = ref(false);
const message = ref<string | null>(null);

const photoAffichee = computed(() => (edition.value ? avatarPhotoChoisi.value : profilAffiche.value.avatarPhoto));
const avatarAffiche = computed(() => (edition.value ? avatarChoisi.value : profilAffiche.value.avatar));

watch(profilAffiche, (profil) => {
  if (edition.value) return;
  pseudo.value = profil.pseudo;
  bio.value = profil.bio;
  avatarChoisi.value = profil.avatar;
  avatarPhotoChoisi.value = profil.avatarPhoto;
  genrePrefere.value = profil.genrePrefere;
});

function basculerEdition(): void {
  if (edition.value) {
    pseudo.value = profilAffiche.value.pseudo;
    bio.value = profilAffiche.value.bio;
    avatarChoisi.value = profilAffiche.value.avatar;
    avatarPhotoChoisi.value = profilAffiche.value.avatarPhoto;
    genrePrefere.value = profilAffiche.value.genrePrefere;
  }
  edition.value = !edition.value;
  message.value = null;
}

async function choisirPhoto(event: Event): Promise<void> {
  const champ = event.target as HTMLInputElement;
  const fichier = champ.files?.[0];
  champ.value = '';
  if (!fichier) return;

  message.value = null;

  try {
    avatarPhotoChoisi.value = await preparerPhotoProfil(fichier);
  } catch (error) {
    message.value = error instanceof Error ? error.message : 'Impossible de préparer cette photo.';
  }
}

function retirerPhoto(): void {
  avatarPhotoChoisi.value = null;
}

async function sauvegarder(): Promise<void> {
  enregistrement.value = true;
  message.value = null;

  try {
    await enregistrer({
      pseudo: pseudo.value,
      bio: bio.value,
      avatar: avatarChoisi.value,
      avatarPhoto: avatarPhotoChoisi.value,
      genrePrefere: genrePrefere.value,
    });
    message.value = 'Profil enregistré.';
    edition.value = false;
  } catch (error) {
    message.value = error instanceof Error ? error.message : 'Impossible d’enregistrer le profil.';
  } finally {
    enregistrement.value = false;
  }
}
</script>

<style scoped src="../css/ProfilPage.css"></style>