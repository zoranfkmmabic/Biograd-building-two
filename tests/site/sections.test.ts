import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { faq, gallery, site } from '../../src/data';
import { GALLERY_TYPES } from '../../src/data/schema';

const DIST = resolve(process.cwd(), 'dist', 'client');
const read = (rel: string) => readFileSync(join(DIST, rel), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml', '.svg']);

describe('Faza 2: početna stranica', () => {
  const html = existsSync(DIST) ? read('index.html') : '';

  it.each(['top', 'projekt', 'zgrada-b', 'zgrada-a', 'galerija', 'kvaliteta', 'biograd', 'lokacija', 'pitanja', 'kontakt'])(
    'postoji odjeljak #%s',
    (id) => {
      expect(html).toMatch(new RegExp(`id="${id}"`));
    },
  );

  it('svaki link izbornika (#...) ima odredište', () => {
    const nav = html.slice(html.indexOf('<header class="nav"'), html.indexOf('</header>'));
    for (const m of nav.matchAll(/href="#([a-z-]+)"/g)) expect(html, m[1]).toMatch(new RegExp(`id="${m[1]}"`));
  });

  it('svaka stavka galerije ima oznaku vrste (stvarna fotografija / vizualizacija / Wikimedia)', () => {
    for (const g of gallery) expect(GALLERY_TYPES).toContain(g.type);
    const figs = html.match(/<span class="gtype [a-z]+">[^<]+<\/span>/g) ?? [];
    expect(figs).toHaveLength(gallery.length);
    for (const f of figs) expect(GALLERY_TYPES.some((t) => f.includes(`>${t}<`))).toBe(true);
  });

  it('Wikimedia fotografije imaju navedene autore i licence', () => {
    expect(html).toMatch(/japus \(CC BY 2\.5\)/);
    expect(html).toMatch(/Andrej Neuherz \(CC BY-SA 3\.0\)/);
  });

  it('FAQ ima 12 pitanja i svako je u HTML-u', () => {
    expect(faq).toHaveLength(12);
    expect(html.match(/<details>/g) ?? []).toHaveLength(12);
  });

  it('2D pročelje (SVG) za 3D je renderirano na poslužitelju sa 6 stanova', () => {
    expect(html).toContain('id="fallback"');
    const svg = html.slice(html.indexOf('<svg id="fac"'));
    expect(svg.slice(0, svg.indexOf('</svg>')).match(/class="unit /g) ?? []).toHaveLength(6);
  });

  it('podaci za chat su u stranici (JSON blok), s 12 FAQ unosa', () => {
    const m = /<script[^>]*id="chat-data"[^>]*>([\s\S]*?)<\/script>/.exec(html);
    expect(m).not.toBeNull();
    const d = JSON.parse(m?.[1] ?? '{}') as { faq: unknown[] };
    expect(d.faq).toHaveLength(12);
  });

  it('3D i karta se ne učitavaju u HTML-u (samo na zahtjev), nema CDN-a', () => {
    expect(html).not.toMatch(/three\.min\.js|maplibre-gl\.js|unpkg|cdn\./);
    expect(html).not.toMatch(/<script[^>]*src="https?:/);
  });

  it('rok popusta se prikazuje kao točan datum iz podataka', () => {
    expect(site.pricing.discountDeadlineConfirmed).toBe(true);
    expect(html).toContain('do 31. siječnja 2027.');
  });

  it('karta: nema napomene o okvirnoj lokaciji kad je lokacija potvrđena; veza prema Google kartama koristi koordinate', () => {
    expect(site.plot.confirmed).toBe(true);
    expect(html).not.toContain('Oznaka je okvirna');
    expect(html).toContain(`query=${site.plot.lat},${site.plot.lon}`);
  });
});

describe('Faza 2: zabranjeni sadržaj u izgrađenoj stranici', () => {
  const files = existsSync(DIST) ? walk(DIST).filter((f) => TEXT.has(extname(f).toLowerCase())) : [];

  it('nigdje nema Esri / arcgisonline (satelit nije licenciran, odluka #24)', () => {
    const hits = files.filter((f) => /arcgisonline|esri/i.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('nema tvrdnje o nagradi ("najbolj…", "osvojio")', () => {
    const hits = files.filter((f) => /najbolj|osvojio/i.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
