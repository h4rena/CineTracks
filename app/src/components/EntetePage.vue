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

<style scoped>
.entete-page {
  width: 100%;
  padding: 0.35rem 0.85rem 0.15rem;
}

.barre-marque {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: 36px;
  min-width: 0;
}

.marque {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  overflow: hidden;
  color: var(--ct-text);
  text-decoration: none;
}

.pastille {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--ct-gold);
  box-shadow: 0 0 10px rgba(242, 184, 75, 0.55);
}

.marque-texte {
  overflow: hidden;
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  color: var(--ct-text);
  white-space: nowrap;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
  max-width: 72%;
}

@media (max-width: 360px) {
  .marque-texte {
    font-size: 0.72rem;
    letter-spacing: 0.1em;
  }
}

.titre-bloc {
  margin-top: 0.85rem;
}

.surtitre {
  margin: 0 0 0.25rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ct-gold);
}

.titre {
  margin: 0;
  max-width: 22ch;
  font-size: 1.6rem;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.035em;
  color: var(--ct-text);
  text-wrap: balance;
}

.sous-titre {
  max-width: 42ch;
  margin: 0.4rem 0 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--ct-muted);
}
</style>
