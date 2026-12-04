<template>
  <div class="etoiles" :class="{ readonly }">
    <button
      v-for="valeur in 5"
      :key="valeur"
      type="button"
      class="etoile"
      :class="{ active: valeur <= (modelValue ?? 0) }"
      :disabled="readonly"
      :aria-label="`${valeur} étoile${valeur > 1 ? 's' : ''}`"
      @click="choisir(valeur)"
    >
      <ion-icon :icon="valeur <= (modelValue ?? 0) ? star : starOutline" />
    </button>
    <button v-if="!readonly && modelValue !== null" type="button" class="effacer" @click="effacer">Effacer</button>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { star, starOutline } from 'ionicons/icons';

const props = withDefaults(
  defineProps<{
    modelValue: number | null;
    readonly?: boolean;
  }>(),
  { readonly: false },
);

const emit = defineEmits<{ 'update:modelValue': [valeur: number | null] }>();

function choisir(valeur: number): void {
  if (!props.readonly) emit('update:modelValue', valeur);
}

function effacer(): void {
  emit('update:modelValue', null);
}
</script>

<style scoped src="../css/RatingStars.css"></style>