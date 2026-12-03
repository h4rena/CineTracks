import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { estConnecte, initialiserAuth } from '@/composables/useAuth';
import { estFirebaseConfigure } from '@/services/firebase';
import TabsPage from '@/views/TabsPage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/tabs/decouverte',
  },
  {
    path: '/connexion',
    component: () => import('@/views/ConnexionPage.vue'),
    meta: { inviteSeulement: true },
  },
  {
    path: '/inscription',
    component: () => import('@/views/InscriptionPage.vue'),
    meta: { inviteSeulement: true },
  },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      {
        path: '',
        redirect: '/tabs/decouverte',
      },
      {
        path: 'decouverte',
        component: () => import('@/views/DecouvertePage.vue'),
      },
      {
        path: 'recherche',
        component: () => import('@/views/RecherchePage.vue'),
      },
      {
        path: 'bibliotheque',
        name: 'bibliotheque',
        component: () => import('@/views/BibliothequePage.vue'),
        meta: { requiertAuth: true },
      },
    ],
  },
  {
    path: '/movie/:id',
    component: () => import('@/views/MovieDetailPage.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginPage.vue'),
  },
  {
    path: '/inscription',
    name: 'inscription',
    component: () => import('@/views/RegisterPage.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  // Sans configuration Firebase, l'application reste utilisable en mode local.
  if (!estFirebaseConfigure) return true;

  await initialiserAuth();

  if (to.meta.requiertAuth && !estConnecte.value) {
    return { path: '/connexion', query: { redirection: to.fullPath } };
  }

  if (to.meta.inviteSeulement && estConnecte.value) {
    return { path: '/tabs/bibliotheque' };
  }

  return true;
});

export default router;
