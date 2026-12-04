<template>
  <span
    class="badge-reseau"
    :class="enLigne ? 'en-ligne' : 'hors-ligne'"
    :aria-label="enLigne ? 'En ligne' : 'Hors ligne'"
  >
    <span class="point-reseau" aria-hidden="true" />
    {{ enLigne ? 'En ligne' : 'Hors ligne' }}
  </span>
</template>

<script setup lang="ts">
import { useReseau } from '@/composables/useReseau';

const { enLigne } = useReseau();
</script>

<style scoped src="../css/BadgeReseau.css"></style>