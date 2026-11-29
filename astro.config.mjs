// @ts-check
import cloudflare from '@astrojs/cloudflare';
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  // Sve stranice su statične (prerender). Samo src/pages/api/inquiry.ts radi na zahtjev (prerender = false).
  adapter: cloudflare({
    // Slike se obrađuju samo pri izgradnji (sharp); u radu nema obrade slika, pa nije potreban IMAGES resurs.
    imageService: 'compile',
  }),
  // Sesije se ne koriste: bez njih adapter ne traži KV resurs "SESSION".
  session: false,
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'hr',
    locales: ['hr', 'en', 'de'],
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    // Skripte se nikad ne ugrađuju u HTML (CSP bez 'unsafe-inline').
    build: { assetsInlineLimit: 0 },
  },
  build: {
    // CSS uvijek u zasebnu datoteku, pa CSP ne treba 'unsafe-inline' za stilove.
    inlineStylesheets: 'never',
  },
});
