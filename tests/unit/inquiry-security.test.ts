import { describe, expect, it } from 'vitest';
import { RATE_LIMIT, checkRateLimit, hashIp, isAllowedOrigin, isAllowedTurnstileHostname, isTurnstileTestSecret } from '../../src/lib/inquiry/security';
import { fakeD1 } from './helpers';

const SITE = 'https://mp-premium-biograd.mp-premium.workers.dev';
const URL_PROD = `${SITE}/api/inquiry`;

describe('isAllowedOrigin', () => {
  it('dopušta SITE_URL i adrese pregleda', () => {
    expect(isAllowedOrigin(SITE, SITE, URL_PROD)).toBe(true);
    expect(isAllowedOrigin('https://phase-3-mp-premium-biograd.mp-premium.workers.dev', SITE, URL_PROD)).toBe(true);
  });
  it('odbija sve ostalo i zahtjev bez Origina', () => {
    expect(isAllowedOrigin(null, SITE, URL_PROD)).toBe(false);
    expect(isAllowedOrigin('https://evil.example', SITE, URL_PROD)).toBe(false);
    expect(isAllowedOrigin('http://mp-premium-biograd.mp-premium.workers.dev', SITE, URL_PROD)).toBe(false);
    expect(isAllowedOrigin('https://evil.com/-mp-premium-biograd.mp-premium.workers.dev', SITE, URL_PROD)).toBe(false);
    expect(isAllowedOrigin('https://x-mp-premium-biograd.mp-premium.workers.dev.evil.com', SITE, URL_PROD)).toBe(false);
    expect(isAllowedOrigin('http://localhost:8787', SITE, URL_PROD)).toBe(false);
  });
  it('lokalni razvoj: samo ista lokalna adresa', () => {
    expect(isAllowedOrigin('http://localhost:8787', SITE, 'http://localhost:8787/api/inquiry')).toBe(true);
    expect(isAllowedOrigin('http://localhost:9999', SITE, 'http://localhost:8787/api/inquiry')).toBe(false);
  });
});

describe('Turnstile hostname', () => {
  it('dopušta našu stranicu, preglede i lokalno; odbija ostalo', () => {
    expect(isAllowedTurnstileHostname('mp-premium-biograd.mp-premium.workers.dev', SITE)).toBe(true);
    expect(isAllowedTurnstileHostname('phase-3-mp-premium-biograd.mp-premium.workers.dev', SITE)).toBe(true);
    expect(isAllowedTurnstileHostname('localhost', SITE)).toBe(true);
    for (const h of [undefined, '', 'evil.example', 'mp-premium-biograd.mp-premium.workers.dev.evil.com', 'other.mp-premium.workers.dev']) {
      expect(isAllowedTurnstileHostname(h, SITE)).toBe(false);
    }
  });
  it('prepoznaje samo Cloudflareove probne tajne ključeve', () => {
    expect(isTurnstileTestSecret('1x0000000000000000000000000000000AA')).toBe(true);
    expect(isTurnstileTestSecret('2x0000000000000000000000000000000AA')).toBe(true);
    expect(isTurnstileTestSecret('0x4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')).toBe(false);
  });
});

describe('hashIp', () => {
  it('SHA-256 hex, ne sadrži IP, mijenja se po danu i soli', async () => {
    const d1 = new Date('2026-12-01T10:00:00Z');
    const h = await hashIp('203.0.113.7', 'sol', d1);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashIp('203.0.113.7', 'sol', d1)).toBe(h);
    expect(await hashIp('203.0.113.7', 'sol', new Date('2026-12-02T10:00:00Z'))).not.toBe(h);
    expect(await hashIp('203.0.113.7', 'druga', d1)).not.toBe(h);
    expect(await hashIp('203.0.113.8', 'sol', d1)).not.toBe(h);
  });
});

describe('checkRateLimit (5 u 10 minuta)', () => {
  it('dopušta 5, šesti blokira, nakon prozora opet dopušta', async () => {
    const { db } = fakeD1();
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT; i++) expect(await checkRateLimit(db, 'h1', t0 + i)).toBe(true);
    expect(await checkRateLimit(db, 'h1', t0 + 10)).toBe(false);
    expect(await checkRateLimit(db, 'h2', t0 + 10)).toBe(true);
    expect(await checkRateLimit(db, 'h1', t0 + 601 + RATE_LIMIT)).toBe(true);
  });
});
