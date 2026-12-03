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

<style scoped>
.etoiles {
  display: flex;
  align-items: center;
  gap: 0.1rem;
}

.etoile {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ct-dim);
  font-size: 1.15rem;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    color 0.12s ease;
}

.etoile:hover:not(:disabled) {
  transform: scale(1.12);
}

.etoile.active {
  color: var(--ct-gold);
  filter: drop-shadow(0 0 5px rgba(242, 184, 75, 0.35));
}

.etoile:disabled {
  cursor: default;
}

.effacer {
  margin-left: 0.4rem;
  padding: 0.15rem 0.4rem;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ct-muted);
  font-size: 0.75rem;
  cursor: pointer;
}

.effacer:hover {
  color: var(--ct-gold);
}
</style>
