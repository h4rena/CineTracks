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
            <img v-if="membre.avatarPhoto" class="avatar" :src="membre.avatarPhoto" alt="" />
            <span v-else class="avatar">{{ membre.avatar }}</span>
            <div class="membre-infos">
              <strong>{{ membre.pseudo }}</strong>
              <p v-if="membre.genrePrefere">{{ membre.genrePrefere }}</p>
              <p class="bio-membre">{{ membre.bio }}</p>
            </div>
            <ion-button
              size="small"
              :fill="estAbonne(membre.uid) ? 'outline' : 'solid'"
              class="btn-suivre"
              :class="{ suivi: estAbonne(membre.uid) }"
              :disabled="!estConnecte"
              @click="basculerAbonnement(membre.uid)"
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
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonPage,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTextarea,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import {
  chevronUpOutline,
  closeOutline,
  createOutline,
  filmOutline,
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
import tmdb, { urlImage } from '@/services/tmdb';
import type { Movie } from '@/types/movie';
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

onIonViewWillEnter(() => {
  remplirDepuisDetail();
  if (estConnecte.value) void rafraichirProfils();
});

onBeforeUnmount(() => {
  if (minuteurRecherche) clearTimeout(minuteurRecherche);
});
</script>

<style scoped>
.toolbar-principale {
  --background: transparent;
  --border-color: transparent;
  --min-height: auto;
  padding: calc(var(--ion-safe-area-top, 0px) + 0.35rem) 0 0;
}

.bloc-segment {
  padding: 0.65rem 1rem 0.45rem;
}

.invitation-connexion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.7rem;
  margin: 0.5rem 1rem 0.9rem;
  padding: 0.9rem;
  border-radius: var(--ct-radius);
  background: linear-gradient(150deg, rgba(138, 111, 209, 0.2), rgba(31, 28, 39, 0.9));
  border: 1px solid rgba(138, 111, 209, 0.3);
}

.invitation-connexion > ion-icon {
  font-size: 1.7rem;
  color: #c9b9f5;
}

.invitation-connexion div {
  flex: 1;
  min-width: 170px;
}

.invitation-connexion strong {
  font-size: 0.9rem;
  color: var(--ct-text);
}

.invitation-connexion p {
  margin: 0.15rem 0 0;
  font-size: 0.77rem;
  line-height: 1.4;
  color: var(--ct-muted);
}

.actions-invitation {
  display: flex;
  gap: 0.4rem;
}

.btn-contour {
  --color: var(--ct-text);
  --border-color: var(--ct-border);
  --border-radius: 999px;
  margin: 0;
}

.btn-plein {
  --background: var(--ct-gold);
  --color: #14121a;
  --border-radius: 999px;
  margin: 0;
}

.composer {
  margin: 0.5rem 1rem 0.9rem;
  border-radius: var(--ct-radius);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
  overflow: hidden;
}

.entete-composer {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  width: 100%;
  padding: 0.8rem;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--ct-gold-soft);
  border: 1px solid rgba(242, 184, 75, 0.3);
  font-size: 1.05rem;
  object-fit: cover;
  overflow: hidden;
}

.placeholder {
  flex: 1;
  font-size: 0.84rem;
  color: var(--ct-dim);
}

.entete-composer > ion-icon {
  color: var(--ct-muted);
}

.formulaire {
  padding: 0 0.8rem 0.9rem;
}

.segment-type {
  margin-bottom: 0.9rem;
}

.selection {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.55rem;
  border-radius: var(--ct-radius-sm);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--ct-border);
}

.selection img,
.affiche-vide {
  width: 42px;
  height: 60px;
  flex-shrink: 0;
  border-radius: 8px;
  object-fit: cover;
  background: #0d0c12;
}

.affiche-vide {
  display: grid;
  place-items: center;
  color: var(--ct-dim);
}

.selection-infos {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.selection-infos span {
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ct-gold);
}

.selection-infos strong {
  font-size: 0.86rem;
  color: var(--ct-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-retirer {
  --color: var(--ct-dim);
  margin: 0;
}

.recherche-media {
  padding-inline: 0;
}

.mini-etat {
  display: grid;
  place-items: center;
  padding: 0.6rem;
}

.resultats {
  list-style: none;
  margin: 0.35rem 0 0;
  padding: 0;
  max-height: 240px;
  overflow-y: auto;
  border-radius: var(--ct-radius-sm);
  border: 1px solid var(--ct-border);
}

.resultat {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 0.5rem;
  border: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  background: rgba(255, 255, 255, 0.02);
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.resultat:hover {
  background: rgba(255, 255, 255, 0.06);
}

.resultat img,
.resultat .affiche-vide {
  width: 34px;
  height: 50px;
}

.resultat-infos {
  display: flex;
  flex-direction: column;
}

.resultat-infos small {
  font-size: 0.62rem;
  color: var(--ct-gold);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.resultat-infos strong {
  font-size: 0.82rem;
  color: var(--ct-text);
}

.ligne-note {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0.75rem 0;
  font-size: 0.8rem;
  color: var(--ct-muted);
}

.champ-avis {
  --background: rgba(255, 255, 255, 0.04);
  --color: var(--ct-text);
  --placeholder-color: var(--ct-dim);
  --padding-start: 12px;
  --padding-end: 12px;
  --padding-top: 10px;
  --padding-bottom: 10px;
  border: 1px solid var(--ct-border);
  border-radius: 12px;
}

.btn-primaire {
  --background: var(--ct-gold);
  --color: #14121a;
  --border-radius: 12px;
  --box-shadow: none;
  margin: 0.75rem 0 0;
}

.erreur {
  margin: 0.5rem 0;
  font-size: 0.8rem;
  color: var(--ion-color-danger);
}

.erreur-page {
  margin-inline: 1rem;
}

.succes {
  margin: 0.5rem 0;
  font-size: 0.8rem;
  color: var(--ion-color-success);
}

.membres {
  padding: 0 1rem 2rem;
}

.resume-membres {
  margin: 0.2rem 0 0.6rem;
  font-size: 0.76rem;
  color: var(--ct-muted);
}

.liste-membres {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.membre {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.7rem;
  border-radius: var(--ct-radius-sm);
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
}

.membre-infos {
  flex: 1;
  min-width: 0;
}

.membre-infos strong {
  font-size: 0.86rem;
  color: var(--ct-text);
}

.membre-infos p {
  margin: 0.1rem 0 0;
  font-size: 0.7rem;
  color: var(--ct-gold);
}

.membre-infos .bio-membre {
  color: var(--ct-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.btn-suivre {
  --border-radius: 999px;
  --background: var(--ct-gold);
  --color: #14121a;
  flex-shrink: 0;
  margin: 0;
  font-size: 0.72rem;
}

.btn-suivre.suivi {
  --background: transparent;
  --color: var(--ct-muted);
  --border-color: var(--ct-border);
}

.etat {
  display: grid;
  place-items: center;
  padding: 2.5rem 1rem;
}

.etat-vide {
  margin: 0;
  padding: 2rem 1.5rem;
  text-align: center;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--ct-muted);
}

.liste-publications {
  list-style: none;
  margin: 0;
  padding: 0 1rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
</style>
