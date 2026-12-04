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

<style scoped>
.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}

.bandeau-local {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin: 0.5rem 1rem;
  padding: 0.7rem 0.8rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(242, 184, 75, 0.09);
  border: 1px solid rgba(242, 184, 75, 0.22);
  font-size: 0.78rem;
  color: var(--ct-muted);
}

.bandeau-local > ion-icon {
  color: var(--ct-gold);
  font-size: 1.2rem;
}

.bandeau-local span {
  flex: 1;
  min-width: 160px;
}

.btn-contour {
  --color: var(--ct-text);
  --border-color: var(--ct-border);
  --border-radius: 999px;
  margin: 0;
}

.carte-profil {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 0.9rem;
  margin: 0.5rem 1rem 0.9rem;
  padding: 1rem;
  border-radius: var(--ct-radius);
  background: linear-gradient(160deg, rgba(138, 111, 209, 0.2), var(--ct-surface) 55%);
  border: 1px solid var(--ct-border);
}

.avatar-geant {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  border-radius: 50%;
  background: rgba(20, 18, 26, 0.45);
  border: 1px solid rgba(242, 184, 75, 0.4);
  font-size: 1.9rem;
  overflow: hidden;
}

.avatar-geant img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-editeur {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.apercu-photo {
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  flex-shrink: 0;
  border-radius: 50%;
  background: rgba(20, 18, 26, 0.45);
  border: 1px solid rgba(242, 184, 75, 0.4);
  font-size: 2rem;
  overflow: hidden;
}

.apercu-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.actions-photo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.35rem;
}

.btn-photo {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem 0.8rem;
  border-radius: 999px;
  background: var(--ct-gold);
  color: #14121a;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-photo:hover {
  background: #f5c45f;
}

.btn-photo ion-icon {
  font-size: 1rem;
}

.champ-photo {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.btn-retirer-photo {
  --color: var(--ct-muted);
  margin: 0;
  min-height: 28px;
  font-size: 0.72rem;
}

.aide-photo {
  font-size: 0.68rem;
  color: var(--ct-dim);
}

.identite {
  flex: 1;
  min-width: 150px;
}

.identite h2 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ct-text);
}

.genre {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin: 0.25rem 0 0;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: var(--ct-gold-soft);
  color: var(--ct-gold);
  font-size: 0.7rem;
  font-weight: 600;
}

.bio {
  margin: 0.5rem 0 0;
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--ct-muted);
}

.btn-modifier {
  --color: var(--ct-text);
  --border-color: var(--ct-border);
  --border-radius: 999px;
  margin: 0;
}

.statistiques {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.4rem;
  margin: 0 1rem 0.9rem;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  padding: 0.6rem 0.25rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.stat strong {
  font-size: 1.05rem;
  color: var(--ct-gold);
}

.stat span {
  font-size: 0.66rem;
  color: var(--ct-muted);
  text-align: center;
}

.alerte-soft {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 1rem 0.9rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(242, 184, 75, 0.1);
  border: 1px solid rgba(242, 184, 75, 0.22);
  font-size: 0.78rem;
  color: var(--ct-muted);
}

.formulaire {
  margin: 0 1rem 0.9rem;
  padding: 1rem;
  border-radius: var(--ct-radius);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
}

.formulaire h3 {
  margin: 0 0 0.9rem;
  font-size: 1rem;
  color: var(--ct-text);
}

.champ {
  margin-bottom: 0.85rem;
}

.champ label,
.champ .label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--ct-muted);
}

.champ-ion {
  --background: rgba(255, 255, 255, 0.04);
  --color: var(--ct-text);
  --placeholder-color: var(--ct-dim);
  --padding-start: 12px;
  --padding-end: 12px;
  --padding-top: 8px;
  --padding-bottom: 8px;
  border: 1px solid var(--ct-border);
  border-radius: 12px;
}

.compteur {
  display: block;
  margin-top: 0.25rem;
  text-align: right;
  font-size: 0.68rem;
  color: var(--ct-dim);
}

.avatars {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.choix-avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--ct-border);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  font-size: 1.15rem;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}

.choix-avatar:hover {
  transform: scale(1.06);
}

.choix-avatar.actif {
  border-color: var(--ct-gold);
  background: var(--ct-gold-soft);
}

.btn-primaire {
  --background: var(--ct-gold);
  --color: #14121a;
  --border-radius: 12px;
  --box-shadow: none;
  margin: 0.25rem 0 0;
}

.message-succes {
  margin: 0.6rem 0 0;
  font-size: 0.8rem;
  color: var(--ion-color-success);
}

.raccourcis {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin: 0 1rem 2rem;
}

.raccourci {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem;
  border-radius: var(--ct-radius-sm);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
  text-decoration: none;
}

.icone-raccourci {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 12px;
  font-size: 1.25rem;
}

.icone-raccourci.violet {
  background: rgba(138, 111, 209, 0.16);
  color: #c9b9f5;
}

.icone-raccourci.dore {
  background: var(--ct-gold-soft);
  color: var(--ct-gold);
}

.texte-raccourci {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.texte-raccourci strong {
  font-size: 0.88rem;
  color: var(--ct-text);
}

.texte-raccourci span {
  font-size: 0.74rem;
  color: var(--ct-muted);
}

.chevron {
  color: var(--ct-dim);
}
</style>
