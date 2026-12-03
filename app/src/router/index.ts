import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { attendreAuthentification, useFirebase } from '@/composables/useFirebase';
import TabsPage from '@/views/TabsPage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/tabs/decouverte',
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
  if (to.name !== 'bibliotheque') return true;

  await attendreAuthentification();
  const { estConnecte } = useFirebase();
  if (estConnecte.value) return true;

  return { name: 'login', query: { redir: to.fullPath } };
});

export default router;
