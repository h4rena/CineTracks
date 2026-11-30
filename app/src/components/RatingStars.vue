<template>
  <div class="etoiles">
    <button
      v-for="valeur in 5"
      :key="valeur"
      type="button"
      class="etoile"
      :class="{ active: valeur <= (modelValue ?? 0), desactive: readonly }"
      :disabled="readonly"
      :aria-label="`${valeur} étoile${valeur > 1 ? 's' : ''}`"
      @click="choisir(valeur)"
    >
      <ion-icon :icon="valeur <= (modelValue ?? 0) ? star : starOutline" />
    </button>
    <ion-button v-if="!readonly && modelValue !== null" fill="clear" size="small" @click="effacer">
      Effacer
    </ion-button>
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';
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

<style scoped>
.etoiles {
  display: flex;
  align-items: center;
  gap: 0.15rem;
}

.etoile {
  background: none;
  border: 0;
  color: #777;
  font-size: 1.4rem;
  padding: 0.1rem;
  cursor: pointer;
}

.etoile.active {
  color: var(--ion-color-secondary);
}

.etoile.desactive {
  cursor: default;
}
</style>
