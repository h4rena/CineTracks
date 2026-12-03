import { useRoute, useRouter } from 'vue-router';

import { estConnecte, initialiserAuth } from '@/composables/useAuth';

interface AuthGuard {
  exigerConnexion: () => Promise<boolean>;
}

/** Redirige vers la connexion si l'utilisateur n'est pas authentifié. */
export function useAuthGuard(): AuthGuard {
  const route = useRoute();
  const router = useRouter();

  async function exigerConnexion(): Promise<boolean> {
    await initialiserAuth();
    if (estConnecte.value) return true;

    await router.replace({ path: '/connexion', query: { redirection: route.fullPath } });
    return false;
  }

  return { exigerConnexion };
}
