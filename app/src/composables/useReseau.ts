import { readonly, ref } from 'vue';

const enLigne = ref(typeof navigator === 'undefined' ? true : navigator.onLine);

if (typeof window !== 'undefined') {
  const mettreAJour = () => {
    enLigne.value = navigator.onLine;
  };

  window.addEventListener('online', mettreAJour);
  window.addEventListener('offline', mettreAJour);
}

export function useReseau() {
  return {
    enLigne: readonly(enLigne),
  };
}
