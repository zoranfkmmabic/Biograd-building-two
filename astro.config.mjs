// @ts-check
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'hr',
    locales: ['hr', 'en', 'de'],
    routing: { prefixDefaultLocale: false },
  },
  build: {
    // CSS uvijek u zasebnu datoteku, pa CSP ne treba 'unsafe-inline' za stilove.
    inlineStylesheets: 'never',
  },
});
