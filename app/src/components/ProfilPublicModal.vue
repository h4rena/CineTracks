<template>
  <ion-modal :is-open="isOpen" @didDismiss="$emit('fermer')">
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ profil?.pseudo ?? 'Profil' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="$emit('fermer')">Fermer</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding contenu-profil">
      <div v-if="chargement" class="etat"><ion-spinner /></div>
      <template v-else-if="profil">
        <div class="profil-header">
          <img v-if="profil.avatarPhoto" class="avatar-profil" :src="profil.avatarPhoto" alt="" />
          <span v-else class="avatar-profil">{{ profil.avatar }}</span>
          <div>
            <h2>{{ profil.pseudo }}</h2>
            <p v-if="profil.genrePrefere" class="genre-profil">{{ profil.genrePrefere }}</p>
            <p class="bio-profil">{{ profil.bio }}</p>
          </div>
        </div>

        <p v-if="erreur" class="erreur">{{ erreur }}</p>

        <h3 class="titre-section">Films aimés / vus</h3>
        <div v-if="films.length === 0" class="etat-vide">Aucun film visible pour ce profil.</div>
        <ul v-else class="liste-films-profil">
          <li v-for="film in films" :key="film.id" class="film-profil">
            <img v-if="film.affiche" :src="urlImage(film.affiche, 'w185')" :alt="film.titre" />
            <div class="film-profil-infos">
              <strong>{{ film.titre }}</strong>
              <span class="statut-film">
                <ion-icon v-if="film.favori" :icon="heartOutline" />
                {{ film.favori ? 'Favori' : film.statut === 'vu' ? 'Vu' : 'À voir' }}
                <template v-if="film.note"> · {{ film.note }}/5</template>
              </span>
            </div>
          </li>
        </ul>
      </template>
      <div v-else class="etat-vide">Profil introuvable.</div>
    </ion-content>
  </ion-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { heartOutline } from 'ionicons/icons';

import { lireBibliothequePublique } from '@/services/bibliothequeFirestore';
import { lireProfilPublic } from '@/services/profilFirestore';
import { urlImage } from '@/services/tmdb';
import type { EntreeBibliotheque } from '@/types/bibliotheque';
import type { Profil } from '@/types/profil';
import { profilParDefaut } from '@/types/profil';

const props = defineProps<{
  isOpen: boolean;
  uid: string | null;
  profilInitial?: Profil | null;
}>();

defineEmits<{ fermer: [] }>();

const profil = ref<Profil | null>(null);
const films = ref<EntreeBibliotheque[]>([]);
const chargement = ref(false);
const erreur = ref<string | null>(null);

async function charger(): Promise<void> {
  if (!props.uid) return;
  chargement.value = true;
  erreur.value = null;
  profil.value = props.profilInitial ?? profilParDefaut(props.uid);
  films.value = [];
  try {
    const [p, f] = await Promise.all([
      lireProfilPublic(props.uid),
      lireBibliothequePublique(props.uid).catch((e) => {
        console.warn('Lecture bibliothèque publique impossible', e);
        erreur.value = 'Impossible de charger les films (permissions Firestore à déployer ?).';
        return [] as EntreeBibliotheque[];
      }),
    ]);
    if (p) profil.value = p;
    films.value = f
      .filter((x) => x.favori || x.statut === 'vu' || x.statut === 'a_voir')
      .sort((a, b) => Number(b.favori) - Number(a.favori));
  } catch (e) {
    console.error('Erreur chargement profil public', e);
    erreur.value = e instanceof Error ? e.message : 'Impossible de charger ce profil.';
  } finally {
    chargement.value = false;
  }
}

watch(
  () => [props.isOpen, props.uid] as const,
  ([ouvert, uid]) => {
    if (ouvert && uid) void charger();
  },
);
</script>

<style scoped src="../css/ProfilPublicModal.css"></style>
