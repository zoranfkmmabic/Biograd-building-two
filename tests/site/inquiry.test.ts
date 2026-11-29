import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const OUT = resolve(process.cwd(), 'dist');
const CLIENT = join(OUT, 'client');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml', '.svg', '.map']);

describe('Faza 3: obrazac za upit', () => {
  const html = existsSync(CLIENT) ? readFileSync(join(CLIENT, 'index.html'), 'utf8') : '';
  const form = html.slice(html.indexOf('<form id="frm"'), html.indexOf('</form>'));

  it('obrazac ima sva polja', () => {
    expect(form).not.toBe('');
    for (const name of ['name', 'contact', 'unit', 'time', 'message', 'viewA', 'consent', 'website']) {
      expect(form, name).toMatch(new RegExp(`name="${name}"`));
    }
    expect(form).toContain('Želim razgledati zgradu A');
    expect(form).toMatch(/<option value="S[456]">/);
    expect(form).toContain('<option value="Nisam siguran">');
  });

  it('privola je obavezna i vodi na /privatnost/', () => {
    const consent = form.match(/<input[^>]*name="consent"[^>]*>/)?.[0] ?? '';
    expect(consent).toMatch(/\brequired\b/);
    expect(consent).toContain('type="checkbox"');
    expect(form).toContain('href="/privatnost/"');
  });

  it('honeypot je skriven od čitača zaslona i izvan tab-redoslijeda', () => {
    expect(form).toMatch(/class="hp" aria-hidden="true"/);
    expect(form).toMatch(/name="website"[^>]*tabindex="-1"/);
  });

  it('postoji Turnstile spremnik s javnim ključem (probni ključ kao zadani)', () => {
    expect(form).toContain('id="ts"');
    expect(form).toMatch(/data-sitekey="[0-9A-Za-z_-]+"/);
  });

  it('ostaje izravan kontakt (e-pošta i telefon) i noscript napomena', () => {
    expect(form).toContain('mailto:info@mp-premium.com');
    expect(form).toContain('<noscript>');
    expect(form).toContain('tel:');
  });

  it('prikazana poruka uspjeha i API je poslužiteljski (nije u dist/client)', () => {
    expect(form).toContain('Vaš upit je zaprimljen');
    expect(form).toContain('unutar 24 sata');
    expect(existsSync(join(CLIENT, 'api', 'inquiry'))).toBe(false);
    expect(existsSync(join(OUT, 'server', 'entry.mjs'))).toBe(true);
  });

  it('CSP dopušta samo Turnstile uz postojeće izvore', () => {
    const headers = readFileSync(join(CLIENT, '_headers'), 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.includes('Content-Security-Policy:'))
      .join(' ');
    expect(headers).toContain("script-src 'self' https://challenges.cloudflare.com;");
    expect(headers).toContain('frame-src https://challenges.cloudflare.com;');
    expect(headers).not.toContain("'unsafe-inline'");
    expect(headers).not.toContain("'unsafe-eval'");
  });

  it('nema tajni u izgrađenim datotekama (dist/)', () => {
    const files = walk(OUT).filter((f) => TEXT.has(extname(f).toLowerCase()));
    const secrets: [string, RegExp][] = [
      ['Resend ključ re_…', /\bre_[A-Za-z0-9]{16,}/],
      ['Turnstile tajni ključ (0x…)', /\b0x4[A-Za-z0-9_-]{20,}/],
      ['probna tajna 1x…AA', /1x0000000000000000000000000000000AA/],
      ['NOTIFY_EMAIL vrijednost', /NOTIFY_EMAIL\s*[:=]\s*["'][^"']+@/],
      ['RESEND_API_KEY vrijednost', /RESEND_API_KEY\s*[:=]\s*["']re_/],
    ];
    for (const [label, re] of secrets) {
      const hits = files.filter((f) => re.test(readFileSync(f, 'utf8')));
      expect(hits, label).toEqual([]);
    }
  });
});
