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

<style scoped>
.badge-reseau {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: var(--ct-muted);
}

.point-reseau {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}

.badge-reseau.en-ligne {
  color: #7bd88f;
  border-color: rgba(123, 216, 143, 0.22);
  background: rgba(123, 216, 143, 0.08);
}

.badge-reseau.hors-ligne {
  color: #f2b84b;
  border-color: rgba(242, 184, 75, 0.28);
  background: rgba(242, 184, 75, 0.1);
}

@media (max-width: 420px) {
  .badge-reseau {
    font-size: 0;
    gap: 0;
    padding: 0.35rem;
  }

  .point-reseau {
    width: 8px;
    height: 8px;
  }
}
</style>
