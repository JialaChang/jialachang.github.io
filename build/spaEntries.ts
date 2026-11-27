import type { Plugin } from 'vite';
import { LEGACY_PATHS, PAGE_PATHS } from '../src/router/paths.ts';

// GitHub Pages has no rewrite rules, so every deep link needs a real file to answer with 200.
// 404.html catches everything else and lets the router redirect.
export function spaEntries(): Plugin {
  const pageFiles = Object.values(PAGE_PATHS)
    .filter((path) => path !== '/')
    .map((path) => `${path.slice(1)}.html`);
  const legacyFiles = Object.keys(LEGACY_PATHS)
    .filter((path) => path !== '/index.html')
    .map((path) => path.slice(1));

  return {
    name: 'starle:spa-entries',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') this.error('index.html is missing from the bundle');

      for (const fileName of [...pageFiles, ...legacyFiles, '404.html']) {
        this.emitFile({ type: 'asset', fileName, source: index.source });
      }
    },
  };
}
