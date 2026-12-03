import { useRoute, useRouter } from 'vue-router';

import { attendreAuthentification, useFirebase } from '@/composables/useFirebase';

interface AuthGuard {
  exigerConnexion: () => Promise<boolean>;
}

/** Redirige vers la connexion si l'utilisateur n'est pas authentifié. */
export function useAuthGuard(): AuthGuard {
  const route = useRoute();
  const router = useRouter();
  const { estConnecte } = useFirebase();

  async function exigerConnexion(): Promise<boolean> {
    await attendreAuthentification();
    if (estConnecte.value) return true;

    await router.replace({ name: 'login', query: { redir: route.fullPath } });
    return false;
  }

  return { exigerConnexion };
}
