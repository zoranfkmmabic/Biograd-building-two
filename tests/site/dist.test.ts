import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildingBUnits, site } from '../../src/data';
import { discountedPrice, formatEUR, formatM2, price } from '../../src/lib/price';
import { areaBreakdown } from '../../src/lib/areas';

const DIST = resolve(process.cwd(), 'dist', 'client');
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml', '.svg', '.webmanifest', '.map']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('izgrađena stranica (dist/)', () => {
  it('dist/ postoji (prvo pokrenite npm run build)', () => {
    expect(existsSync(DIST), 'dist/ ne postoji').toBe(true);
  });

  const files = existsSync(DIST) ? walk(DIST) : [];
  const textFiles = files.filter((f) => TEXT_EXT.has(extname(f).toLowerCase()));
  const htmlFiles = files.filter((f) => f.endsWith('.html'));

  it('ima HTML stranica', () => {
    expect(htmlFiles.length).toBeGreaterThan(0);
  });

  const banned: [string, RegExp][] = [
    ['pričuva', /pri[čc]uv/i],
    ['dizalo', /dizalo/i],
    ['lift', /\blift\b/i],
    ['osobna imena', /Peji[ćc]|Mabi[ćc]|\bStipe\b|\bJerko\b|\bIrena\b|\bZoran\b/i],
  ];

  it.each(banned)('nigdje ne spominje: %s', (_label, re) => {
    const hits = textFiles.filter((f) => re.test(readFileSync(f, 'utf8'))).map((f) => relative(DIST, f));
    expect(hits).toEqual([]);
  });

  it('svaki <img> ima neprazan alt', () => {
    const problems: string[] = [];
    for (const f of htmlFiles) {
      const html = readFileSync(f, 'utf8');
      for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
        const alt = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[0]);
        if (!alt || !(alt[1] ?? alt[2] ?? '').trim()) problems.push(`${relative(DIST, f)}: ${m[0]}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('svaki interni href/src vodi na postojeću datoteku', () => {
    const missing: string[] = [];
    for (const f of htmlFiles) {
      const html = readFileSync(f, 'utf8');
      for (const m of html.matchAll(/\b(?:href|src)\s*=\s*"([^"]*)"/gi)) {
        const raw = m[1] ?? '';
        // preskoči vanjske adrese, mailto:, tel: i sidra
        if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
        const path = decodeURIComponent(raw.split(/[?#]/)[0] ?? '');
        const t = normalize(path.startsWith('/') ? join(DIST, path) : resolve(dirname(f), path));
        const ok =
          (existsSync(t) && (statSync(t).isFile() || existsSync(join(t, 'index.html')))) ||
          existsSync(`${t}.html`);
        if (!ok) missing.push(`${relative(DIST, f)} -> ${raw}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

// ---- Faza 1: sadržaj stranica ----
const read = (rel: string) => readFileSync(join(DIST, rel), 'utf8');
const nbsp = (s: string) => s.replace(/\u00A0/g, ' ');

describe('stranice i sadržaj (Faza 1)', () => {
  it.each(['index.html', 'en/index.html', 'de/index.html', '404.html', 'impressum/index.html', 'privatnost/index.html', 'sitemap.xml', 'robots.txt'])(
    'postoji dist/%s',
    (rel) => {
      expect(existsSync(join(DIST, rel))).toBe(true);
    },
  );

  it('<html lang> je ispravan, a en/de/impressum/privatnost/404 su noindex', () => {
    expect(read('index.html')).toContain('<html lang="hr"');
    expect(read('en/index.html')).toContain('<html lang="en"');
    expect(read('de/index.html')).toContain('<html lang="de"');
    for (const p of ['en/index.html', 'de/index.html', '404.html', 'impressum/index.html', 'privatnost/index.html']) {
      expect(read(p), p).toMatch(/<meta name="robots" content="noindex/);
    }
    expect(read('index.html')).not.toMatch(/name="robots"/);
  });

  it('broj slobodnih stanova u hero oznaci jednak je podacima', () => {
    const free = buildingBUnits.filter((u) => u.status === 'slobodno').length;
    const html = read('index.html');
    expect(html).toContain(`data-free-count="${free}"`);
    expect(html.match(/<article class="card"/g) ?? []).toHaveLength(free);
    expect(html).toMatch(/Zgrada B · preostala su još samo 3 stana/);
  });

  it('svaka kartica slobodnog stana prikazuje točnu cijenu i cijenu s popustom', () => {
    const html = nbsp(read('index.html'));
    for (const u of buildingBUnits.filter((x) => x.status === 'slobodno')) {
      const start = html.indexOf(`<article class="card" id="stan-${u.unit.toLowerCase()}"`);
      const card = start < 0 ? "" : html.slice(start, html.indexOf("</article>", start));
      expect(card, `kartica ${u.unit}`).not.toBe('');
      expect(card).toContain(nbsp(formatEUR(price(u.area, site))));
      expect(card).toContain(nbsp(formatEUR(discountedPrice(u.area, site))));
      expect(card).toContain(`Pošalji upit za ${u.unit}`);
      expect(card).toContain('Dodatni WC');
      expect(card).toMatch(/<img[^>]*alt="Tlocrt/);
    }
  });

  it('kartice slobodnih stanova prikazuju razradu površina i prodajnu površinu', () => {
    const html = nbsp(read('index.html'));
    for (const u of buildingBUnits.filter((x) => x.status === 'slobodno')) {
      const start = html.indexOf(`<article class="card" id="stan-${u.unit.toLowerCase()}"`);
      const card = html.slice(start, html.indexOf('</article>', start));
      expect(card).toContain('Ukupno neto (unutra)');
      expect(card).toContain(nbsp(formatM2(u.netArea ?? 0)));
      expect(card).toContain('Prodajna površina');
      expect(card).toContain('Udio u parkingu i okolišu');
      expect(card).toContain(nbsp(formatM2(areaBreakdown(u).shareParkingSurroundings)));
      expect(card).toContain('+ udio u parkingu i okolišu.');
      for (const o of areaBreakdown(u).outdoor) expect(card).toContain(nbsp(`${formatM2(o.area)} × ${o.coefficient.toFixed(2).replace('.', ',')} = ${formatM2(o.weighted)}`));
      expect(card).toContain(nbsp(formatM2(u.area)));
      expect(card).toContain('Tlocrt iz arhitektonskog projekta');
      for (const r of u.rooms) expect(card).toContain(nbsp(formatM2(r.area)));
    }
  });

  it('Zgrada B ima galeriju nacrta cijele zgrade', () => {
    const html = read('index.html');
    expect(html).toContain('id="nacrti-zgrade"');
    expect(html.match(/class="dr-open"/g) ?? []).toHaveLength(3);
  });

  it('prodani stanovi u tablici nemaju cijenu, samo pill „Prodano”', () => {
    const html = nbsp(read('index.html'));
    for (const u of buildingBUnits.filter((x) => x.status === 'prodano')) {
      const rs = html.indexOf(`<tr data-unit-row="${u.unit}"`);
      const row = rs < 0 ? "" : html.slice(rs, html.indexOf("</tr>", rs));
      expect(row, `redak ${u.unit}`).not.toBe('');
      expect(row).toContain('Prodano');
      expect(row).not.toContain('€');
      expect(row).not.toContain(nbsp(formatEUR(price(u.area, site))));
    }
  });

  it('nema inline <script> ni style="" atributa (CSP)', () => {
    const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
    for (const f of htmlFiles) {
      const html = readFileSync(f, 'utf8');
      // podatkovni blokovi (JSON) nisu izvršni kod pa ih CSP dopušta
      expect(html, relative(DIST, f)).not.toMatch(/<script\b(?![^>]*(?:\bsrc=|type="application\/(?:ld\+)?json"))/i);
      expect(html, relative(DIST, f)).not.toMatch(/<style\b/i);
      expect(html, relative(DIST, f)).not.toMatch(/\sstyle\s*=/i);
    }
  });

  it('robots.txt upućuje na sitemap, sitemap navodi početnu stranicu', () => {
    expect(read('robots.txt')).toMatch(/Sitemap: https:\/\/\S+\/sitemap\.xml/);
    expect(read('sitemap.xml')).toMatch(/<loc>https:\/\/\S+\/<\/loc>/);
  });
});
