<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="toolbar-principale">
        <EntetePage
          surtitre="Communauté"
          titre="Social"
          sous-titre="Suivez des cinéphiles, partagez vos avis et recommandez vos découvertes."
        >
          <template #actions>
            <CompteButton />
          </template>
        </EntetePage>
      </ion-toolbar>
      <div class="bloc-segment">
        <ion-segment :value="onglet" class="segment-principal" @ion-change="changerOnglet">
          <ion-segment-button value="fil"><ion-label>Fil</ion-label></ion-segment-button>
          <ion-segment-button value="decouvrir"><ion-label>Découvrir</ion-label></ion-segment-button>
          <ion-segment-button value="membres"><ion-label>Membres</ion-label></ion-segment-button>
        </ion-segment>
      </div>
    </ion-header>

    <ion-content>
      <div v-if="!estConnecte" class="invitation-connexion">
        <ion-icon :icon="peopleOutline" />
        <div>
          <strong>Rejoignez la communauté CineTracks</strong>
          <p>Connectez-vous pour suivre des membres, publier vos avis et recommander des titres.</p>
        </div>
        <div class="actions-invitation">
          <ion-button size="small" fill="outline" class="btn-contour" router-link="/connexion">Se connecter</ion-button>
          <ion-button size="small" class="btn-plein" router-link="/inscription">S’inscrire</ion-button>
        </div>
      </div>

      <section v-if="estConnecte" class="composer">
        <button type="button" class="entete-composer" @click="composeurOuvert = !composeurOuvert">
          <img v-if="profilAffiche.avatarPhoto" class="avatar" :src="profilAffiche.avatarPhoto" alt="" />
          <span v-else class="avatar">{{ profilAffiche.avatar }}</span>
          <span class="placeholder">Partager un avis ou une recommandation…</span>
          <ion-icon :icon="composeurOuvert ? chevronUpOutline : createOutline" />
        </button>

        <div v-if="composeurOuvert" class="formulaire">
          <ion-segment :value="typePublication" class="segment-type" @ion-change="changerType">
            <ion-segment-button value="avis"><ion-label>Avis</ion-label></ion-segment-button>
            <ion-segment-button value="recommandation"><ion-label>Recommandation</ion-label></ion-segment-button>
          </ion-segment>

          <div v-if="selection" class="selection">
            <img v-if="afficheSelection" :src="afficheSelection" :alt="selection.title" />
            <div v-else class="affiche-vide"><ion-icon :icon="filmOutline" /></div>
            <div class="selection-infos">
              <span>{{ selection.media_type === 'serie' ? 'Série' : 'Film' }}</span>
              <strong>{{ selection.title }}</strong>
            </div>
            <ion-button fill="clear" size="small" class="btn-retirer" @click="selection = null">
              <ion-icon :icon="closeOutline" slot="icon-only" />
            </ion-button>
          </div>

          <template v-else>
            <ion-searchbar
              v-model="rechercheMedia"
              placeholder="Rechercher un film ou une série…"
              :debounce="300"
              class="recherche-media"
            />
            <div v-if="rechercheEnCours" class="mini-etat"><ion-spinner name="dots" /></div>
            <ul v-else-if="resultatsMedia.length > 0" class="resultats">
              <li v-for="media in resultatsMedia" :key="`${media.media_type}-${media.id}`">
                <button type="button" class="resultat" @click="choisirMedia(media)">
                  <img v-if="afficheMedia(media)" :src="afficheMedia(media)" :alt="media.title" />
                  <span v-else class="affiche-vide"><ion-icon :icon="filmOutline" /></span>
                  <span class="resultat-infos">
                    <small>{{ media.media_type === 'serie' ? 'Série' : 'Film' }}</small>
                    <strong>{{ media.title }}</strong>
                  </span>
                </button>
              </li>
            </ul>
          </template>

          <div class="ligne-note">
            <span>Votre note</span>
            <RatingStars v-model="note" />
          </div>

          <ion-textarea
            v-model="texte"
            class="champ-avis"
            placeholder="Votre avis, votre recommandation…"
            :auto-grow="true"
            :maxlength="800"
            :rows="3"
          />

          <p v-if="erreurPublication" class="erreur">{{ erreurPublication }}</p>
          <p v-if="messagePublication" class="succes">{{ messagePublication }}</p>

          <ion-button
            expand="block"
            class="btn-primaire"
            :disabled="!selection || !texte.trim() || envoi"
            @click="publier"
          >
            <ion-spinner v-if="envoi" name="dots" slot="start" />
            <ion-icon v-else :icon="sendOutline" slot="start" />
            Publier
          </ion-button>
        </div>
      </section>

      <section v-if="onglet === 'membres'" class="membres">
        <ion-searchbar v-model="rechercheMembre" placeholder="Rechercher un membre…" :debounce="200" />
        <p class="resume-membres">{{ membresFiltres.length }} {{ membresFiltres.length > 1 ? 'membres' : 'membre' }}</p>

        <div v-if="membresFiltres.length === 0" class="etat-vide">
          Aucun membre trouvé pour le moment. Invitez vos amis à rejoindre CineTracks.
        </div>

        <ul v-else class="liste-membres">
          <li v-for="membre in membresFiltres" :key="membre.uid" class="membre">
            <button type="button" class="membre-identite" @click="ouvrirProfil(membre)">
              <img v-if="membre.avatarPhoto" class="avatar" :src="membre.avatarPhoto" alt="" />
              <span v-else class="avatar">{{ membre.avatar }}</span>
              <div class="membre-infos">
                <strong>{{ membre.pseudo }}</strong>
                <p v-if="membre.genrePrefere">{{ membre.genrePrefere }}</p>
                <p class="bio-membre">{{ membre.bio }}</p>
              </div>
            </button>
            <ion-button
              size="small"
              :fill="estAbonne(membre.uid) ? 'outline' : 'solid'"
              class="btn-suivre"
              :class="{ suivi: estAbonne(membre.uid) }"
              :disabled="!estConnecte"
              @click.stop="basculerAbonnement(membre.uid)"
            >
              <ion-icon :icon="estAbonne(membre.uid) ? personRemoveOutline : personAddOutline" slot="start" />
              {{ estAbonne(membre.uid) ? 'Suivi' : 'Suivre' }}
            </ion-button>
          </li>
        </ul>
      </section>

      <template v-else>
        <p v-if="erreur && estConnecte" class="erreur erreur-page">{{ erreur }}</p>

        <div v-if="chargement" class="etat"><ion-spinner /></div>
        <div v-else-if="publicationsAffichees.length === 0" class="etat-vide">
          {{
            onglet === 'fil'
              ? 'Votre fil est vide. Suivez des membres dans l’onglet Membres ou découvrez les avis récents.'
              : 'Aucune publication pour le moment. Soyez la première personne à partager un avis.'
          }}
        </div>
        <ul v-else class="liste-publications">
          <li v-for="publication in publicationsAffichees" :key="publication.id">
            <PublicationCard
              :publication="publication"
              :est-moi="publication.auteurId === uid"
              @supprimer="supprimerPublication"
            />
          </li>
        </ul>
      </template>

      <ion-modal :is-open="profilOuvert" @didDismiss="fermerProfil">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ profilSelectionne?.pseudo ?? 'Profil' }}</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="fermerProfil">Fermer</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding contenu-profil">
          <div v-if="chargementProfil" class="etat"><ion-spinner /></div>
          <template v-else-if="profilSelectionne">
            <div class="profil-header">
              <img v-if="profilSelectionne.avatarPhoto" class="avatar-profil" :src="profilSelectionne.avatarPhoto" alt="" />
              <span v-else class="avatar-profil">{{ profilSelectionne.avatar }}</span>
              <div>
                <h2>{{ profilSelectionne.pseudo }}</h2>
                <p v-if="profilSelectionne.genrePrefere" class="genre-profil">{{ profilSelectionne.genrePrefere }}</p>
                <p class="bio-profil">{{ profilSelectionne.bio }}</p>
              </div>
            </div>

            <p v-if="erreurProfil" class="erreur">{{ erreurProfil }}</p>

            <h3 class="titre-section">Films aimés / vus</h3>
            <div v-if="filmsProfil.length === 0" class="etat-vide">Aucun film visible pour ce profil.</div>
            <ul v-else class="liste-films-profil">
              <li v-for="film in filmsProfil" :key="film.id" class="film-profil">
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
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonModal,
  IonPage,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  chevronUpOutline,
  closeOutline,
  createOutline,
  filmOutline,
  heartOutline,
  peopleOutline,
  personAddOutline,
  personRemoveOutline,
  sendOutline,
} from 'ionicons/icons';

import CompteButton from '@/components/CompteButton.vue';
import EntetePage from '@/components/EntetePage.vue';
import PublicationCard from '@/components/PublicationCard.vue';
import RatingStars from '@/components/RatingStars.vue';
import { estConnecte, uid } from '@/composables/useAuth';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { useProfil } from '@/composables/useProfil';
import { useSocial } from '@/composables/useSocial';
import { lireBibliothequePublique } from '@/services/bibliothequeFirestore';
import { lireProfilPublic } from '@/services/profilFirestore';
import tmdb, { urlImage } from '@/services/tmdb';
import type { EntreeBibliotheque } from '@/types/bibliotheque';
import type { Movie } from '@/types/movie';
import type { Profil } from '@/types/profil';
import type { Publication, TypePublication } from '@/types/publication';

type Onglet = 'fil' | 'decouvrir' | 'membres';

const route = useRoute();
const { exigerConnexion } = useAuthGuard();
const { profilAffiche } = useProfil();
const {
  publications,
  profils,
  erreur,
  chargement,
  fil,
  estAbonne,
  rafraichirProfils,
  basculerAbonnement,
  publier: publierAvis,
  supprimer,
} = useSocial();

const onglet = ref<Onglet>('fil');
const composeurOuvert = ref(false);
const typePublication = ref<TypePublication>('avis');
const selection = ref<Movie | null>(null);
const rechercheMedia = ref('');
const resultatsMedia = ref<Movie[]>([]);
const rechercheEnCours = ref(false);
const note = ref<number | null>(null);
const texte = ref('');
const envoi = ref(false);
const erreurPublication = ref<string | null>(null);
const messagePublication = ref<string | null>(null);
const rechercheMembre = ref('');
const profilOuvert = ref(false);
const profilSelectionne = ref<Profil | null>(null);
const filmsProfil = ref<EntreeBibliotheque[]>([]);
const chargementProfil = ref(false);
const erreurProfil = ref<string | null>(null);

let minuteurRecherche: ReturnType<typeof setTimeout> | null = null;

const publicationsAffichees = computed(() => (onglet.value === 'fil' ? fil.value : publications.value));

const membresFiltres = computed(() => {
  const recherche = rechercheMembre.value.trim().toLowerCase();
  if (!recherche) return profils.value;
  return profils.value.filter((membre) =>
    `${membre.pseudo} ${membre.bio} ${membre.genrePrefere}`.toLowerCase().includes(recherche),
  );
});

const afficheSelection = computed(() => urlImage(selection.value?.poster_path ?? null, 'w185'));

function afficheMedia(media: Movie): string | undefined {
  return urlImage(media.poster_path, 'w185');
}

function changerOnglet(event: CustomEvent): void {
  const valeur = (event.detail as { value?: string }).value;
  if (valeur === 'fil' || valeur === 'decouvrir' || valeur === 'membres') {
    onglet.value = valeur;
  }
}

function changerType(event: CustomEvent): void {
  const valeur = (event.detail as { value?: string }).value;
  if (valeur === 'avis' || valeur === 'recommandation') typePublication.value = valeur;
}

async function chercherMedia(): Promise<void> {
  const recherche = rechercheMedia.value.trim();
  if (recherche.length < 2) {
    resultatsMedia.value = [];
    rechercheEnCours.value = false;
    return;
  }

  rechercheEnCours.value = true;
  try {
    const page = await tmdb.rechercher(recherche);
    resultatsMedia.value = page.results.slice(0, 6);
  } catch {
    resultatsMedia.value = [];
  } finally {
    rechercheEnCours.value = false;
  }
}

watch(rechercheMedia, () => {
  if (minuteurRecherche) clearTimeout(minuteurRecherche);
  minuteurRecherche = setTimeout(() => {
    void chercherMedia();
  }, 350);
});

function choisirMedia(media: Movie): void {
  selection.value = media;
  resultatsMedia.value = [];
  rechercheMedia.value = '';
  composeurOuvert.value = true;
}

function remplirDepuisDetail(): void {
  const type = route.query.mediaType === 'serie' ? 'serie' : 'film';
  const id = Number(route.query.mediaId);
  const titre = typeof route.query.mediaTitre === 'string' ? route.query.mediaTitre : '';
  if (!Number.isInteger(id) || id <= 0 || !titre) return;

  selection.value = {
    id,
    media_type: type,
    title: titre,
    overview: '',
    poster_path: typeof route.query.mediaAffiche === 'string' ? route.query.mediaAffiche : null,
    backdrop_path: null,
    release_date: '',
    vote_average: 0,
    vote_count: 0,
    genre_ids: [],
  };
  composeurOuvert.value = true;
  onglet.value = 'fil';
}

async function publier(): Promise<void> {
  erreurPublication.value = null;
  messagePublication.value = null;

  if (!estConnecte.value && !(await exigerConnexion())) return;
  if (!selection.value) {
    erreurPublication.value = 'Choisissez un film ou une série à recommander.';
    return;
  }

  envoi.value = true;
  try {
    await publierAvis(selection.value, profilAffiche.value, typePublication.value, texte.value, note.value);
    texte.value = '';
    note.value = null;
    selection.value = null;
    messagePublication.value = 'Publication partagée.';
    onglet.value = 'fil';
  } catch (error) {
    erreurPublication.value = error instanceof Error ? error.message : 'Impossible de publier.';
  } finally {
    envoi.value = false;
  }
}

async function supprimerPublication(publication: Publication): Promise<void> {
  try {
    await supprimer(publication);
  } catch (error) {
    console.error('Erreur de suppression de la publication', error);
  }
}

async function ouvrirProfil(membre: Profil): Promise<void> {
  profilSelectionne.value = membre;
  profilOuvert.value = true;
  chargementProfil.value = true;
  erreurProfil.value = null;
  filmsProfil.value = [];
  try {
    const [profil, films] = await Promise.all([
      lireProfilPublic(membre.uid),
      lireBibliothequePublique(membre.uid),
    ]);
    if (profil) profilSelectionne.value = profil;
    filmsProfil.value = films
      .filter((f) => f.favori || f.statut === 'vu' || f.statut === 'a_voir')
      .sort((a, b) => Number(b.favori) - Number(a.favori));
  } catch (error) {
    erreurProfil.value = error instanceof Error ? error.message : 'Impossible de charger ce profil.';
  } finally {
    chargementProfil.value = false;
  }
}

function fermerProfil(): void {
  profilOuvert.value = false;
}

onIonViewWillEnter(() => {
  remplirDepuisDetail();
  void rafraichirProfils();
});

onBeforeUnmount(() => {
  if (minuteurRecherche) clearTimeout(minuteurRecherche);
});
</script>

<style scoped src="../css/SocialPage.css"></style>