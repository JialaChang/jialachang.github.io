import {
  createRouter,
  createWebHistory,
  isNavigationFailure,
  loadRouteLocation,
  NavigationFailureType,
  type RouteRecordRaw,
} from 'vue-router';
import { coverPage, revealPage } from './pageVeil';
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
    meta: {
      title: '三體模擬',
      quote:
        '「太陽快落下去了，你們的孩子居然不害怕？」\n「當然不害怕，她知道明天太陽還會升起來的。」',
    },
  },
  {
    name: 'resistance',
    path: PAGE_PATHS.resistance,
    component: () => import('@/features/resistance/ResistanceView.vue'),
    meta: {
      title: '抗戰到底',
      quote:
        '「我們始終相信，暴力是不能打垮我們的。終有一天，會由敵人製造的廢墟中出現嶄新的國家，只要地球存在，這個國家就將繼續存在。敵如進攻南京，我們就保衛南京。敵如進攻四川，我們就保衛四川。只要敵人繼續侵略，我們就繼續抵抗。敵人不懂得中國領土是不可征服的，中國是毀滅不了的。在敵人侵略下，中國只要有一處自由場所，國民政府將依然作為最高權力機關存在。」── 蔣介石',
    },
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

router.beforeEach(async (to, from) => {
  // The first navigation starts already covered, and staying on a page needs no transition.
  if (from.matched.length === 0 || to.path === from.path) return;
  // The page chunk downloads while the veil fades in.
  await Promise.all([coverPage(), loadRouteLocation(to)]);
});

router.afterEach((to, _from, failure) => {
  // The navigation that cancelled this one is still running and reveals the page itself.
  if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return;

  if (!failure) {
    const { title, quote } = to.meta;
    document.title = title ? `${SITE_NAME} — ${title}` : SITE_NAME;
    // Page-level html/body styles key off this attribute so they cannot leak between routes.
    // It changes behind the veil, so the page being left never shows the next theme.
    document.documentElement.dataset.page = String(to.name);
    if (quote) console.log(quote);
  }
  void revealPage();
});

// A page chunk that fails to load must not leave the veil up.
router.onError(() => void revealPage());
