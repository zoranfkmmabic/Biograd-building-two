// Sve fotografije su u src/assets/img; podaci (gallery.json, units.json ...) ih navode kao "/img/<ime>".
import type { ImageMetadata } from 'astro';

const all = import.meta.glob<{ default: ImageMetadata }>('/src/assets/img/*.{webp,png,jpg}', { eager: true });

export function asset(file: string): ImageMetadata {
  const m = all[`/src/assets${file}`];
  if (!m) throw new Error(`Slika ne postoji u src/assets: ${file}`);
  return m.default;
}
