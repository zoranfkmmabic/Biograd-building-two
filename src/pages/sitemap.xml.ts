import type { APIRoute } from 'astro';
import { SITE_URL } from '../config';

// Samo stranice koje želimo u tražilicama. /en/ i /de/ su noindex dok ne budu prevedene (faza 4);
// impressum i privatnost su noindex pa ih ovdje nema.
const PATHS = ['/'];

export const GET: APIRoute = () => {
  const urls = PATHS.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
