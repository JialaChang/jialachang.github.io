import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { LEGACY_PATHS, PAGE_PATHS } from './paths';

const SITE_NAME = 'Starle Web';

const pageRoutes: RouteRecordRaw[] = [
  {
    name: 'home',
    path: PAGE_PATHS.home,
    component: () => import('@/features/home/HomeView.vue'),
  },
  {
    name: 'poem',
    path: PAGE_PATHS.poem,
    component: () => import('@/features/poem/PoemView.vue'),
    meta: { title: '詩詞推薦' },
  },
  {
    name: 'threebody',
    path: PAGE_PATHS.threebody,
    component: () => import('@/features/threebody/ThreeBodyView.vue'),
    meta: { title: '三體模擬' },
  },
  {
    name: 'resistance',
    path: PAGE_PATHS.resistance,
    component: () => import('@/features/resistance/ResistanceView.vue'),
    meta: { title: '抗戰到底' },
  },
];

const legacyRoutes: RouteRecordRaw[] = Object.entries(LEGACY_PATHS).map(([path, redirect]) => ({
  path,
  redirect,
}));

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [...pageRoutes, ...legacyRoutes, { path: '/:pathMatch(.*)*', redirect: PAGE_PATHS.home }],
  scrollBehavior: () => ({ top: 0 }),
});

router.afterEach((to) => {
  const { title } = to.meta;
  document.title = title ? `${SITE_NAME} — ${title}` : SITE_NAME;
  // Page-level html/body styles key off this attribute so they cannot leak between routes.
  document.documentElement.dataset.page = String(to.name);
});
