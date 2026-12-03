import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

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
        component: () => import('@/views/BibliothequePage.vue'),
      },
    ],
  },
  {
    path: '/movie/:id',
    component: () => import('@/views/MovieDetailPage.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
