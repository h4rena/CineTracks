<template>
  <div class="entete-page">
    <div class="barre-marque">
      <router-link to="/tabs/decouverte" class="marque" aria-label="CineTracks, accueil">
        <span class="pastille" aria-hidden="true" />
        <span class="marque-texte">CineTracks</span>
      </router-link>
      <div class="actions">
        <BadgeReseau />
        <slot name="actions" />
      </div>
    </div>

    <div class="titre-bloc">
      <p v-if="surtitre" class="surtitre">{{ surtitre }}</p>
      <h1 class="titre">{{ titre }}</h1>
      <p v-if="sousTitre" class="sous-titre">{{ sousTitre }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import BadgeReseau from '@/components/BadgeReseau.vue';

withDefaults(
  defineProps<{
    titre: string;
    surtitre?: string;
    sousTitre?: string;
  }>(),
  {
    surtitre: undefined,
    sousTitre: undefined,
  },
);
</script>

<style scoped src="../css/EntetePage.css"></style>