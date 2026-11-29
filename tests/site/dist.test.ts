import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST = resolve(process.cwd(), 'dist');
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
