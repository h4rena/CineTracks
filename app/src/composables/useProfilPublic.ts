import { ref } from 'vue';

import type { Profil } from '@/types/profil';

const ouvert = ref(false);
const uidSelectionne = ref<string | null>(null);
const profilInitial = ref<Profil | null>(null);

export function useProfilPublic() {
  function ouvrir(uid: string, profil?: Profil | null): void {
    if (!uid) return;
    uidSelectionne.value = uid;
    profilInitial.value = profil ?? null;
    ouvert.value = true;
  }

  function fermer(): void {
    ouvert.value = false;
  }

  return { ouvert, uidSelectionne, profilInitial, ouvrir, fermer };
}
