// Shared with the build plugin, so this file must stay free of Vue and DOM imports.
export const PAGE_PATHS = {
  home: '/',
  poem: '/poem',
  threebody: '/threebody',
} as const;

// URLs from the pre-Vue site that may still be bookmarked or linked.
export const LEGACY_PATHS: Record<string, string> = {
  '/index.html': PAGE_PATHS.home,
  '/src/poem/poem.html': PAGE_PATHS.poem,
  '/src/threebody/threebody.html': PAGE_PATHS.threebody,
};
