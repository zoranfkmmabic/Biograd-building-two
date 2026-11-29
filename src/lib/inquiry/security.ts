// Zaštita API-ja: provjera podrijetla zahtjeva, hash IP adrese, ograničenje broja upita.

/** Najmanje što trebamo od D1 baze (olakšava lažnu bazu u testovima). */
export interface D1Like {
  prepare(sql: string): D1StatementLike;
}
export interface D1StatementLike {
  bind(...values: unknown[]): D1StatementLike;
  run(): Promise<{ meta?: { last_row_id?: number } }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

// Adrese pregleda (wrangler preview): https://<grana>-mp-premium-biograd.mp-premium.workers.dev
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9][a-z0-9-]*-mp-premium-biograd\.mp-premium\.workers\.dev$/;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Samo zahtjevi s naše stranice: Origin mora biti SITE_URL, adresa pregleda ili (samo pri lokalnom razvoju)
 * ista lokalna adresa s kojom je zahtjev stigao. Zahtjev bez Origin zaglavlja se odbija
 * (preglednik ga uvijek šalje uz POST).
 */
export function isAllowedOrigin(origin: string | null, siteUrl: string, requestUrl: string): boolean {
  if (!origin) return false;
  let site: string;
  try {
    site = new URL(siteUrl).origin;
  } catch {
    return false;
  }
  if (origin === site) return true;
  if (PREVIEW_ORIGIN.test(origin)) return true;
  try {
    const req = new URL(requestUrl);
    if (LOCAL_HOSTS.has(req.hostname) && origin === req.origin) return true;
  } catch {
    /* neispravan URL: odbij */
  }
  return false;
}

const PREVIEW_HOST = /^[a-z0-9][a-z0-9-]*-mp-premium-biograd\.mp-premium\.workers\.dev$/;

/**
 * Hostname iz Turnstile odgovora (siteverify) mora biti naša stranica, pregled ili lokalni razvoj
 * (dodatna zaštita uz popis hostova u Turnstile widgetu).
 */
export function isAllowedTurnstileHostname(hostname: string | undefined, siteUrl: string): boolean {
  if (!hostname) return false;
  let siteHost: string;
  try {
    siteHost = new URL(siteUrl).hostname;
  } catch {
    return false;
  }
  return hostname === siteHost || PREVIEW_HOST.test(hostname) || LOCAL_HOSTS.has(hostname) || hostname === '::1';
}

/** Cloudflareovi javni probni tajni ključevi (1x…AA, 2x…AA, 3x…AA): ne vraćaju naš hostname. */
export const isTurnstileTestSecret = (secret: string): boolean => /^[123]x0{31}AA$/.test(secret);

const hex =(buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** SHA-256(sol + dan + IP). Sirova IP adresa se nikad ne sprema; sol se mijenja svaki dan. */
export async function hashIp(ip: string, salt: string, now: Date = new Date()): Promise<string> {
  const day = now.toISOString().slice(0, 10);
  const data = new TextEncoder().encode(`${salt}|${day}|${ip}`);
  return hex(await crypto.subtle.digest('SHA-256', data));
}

export const RATE_LIMIT = 5;
export const RATE_WINDOW_SECONDS = 10 * 60;

/**
 * Najviše `limit` upita po IP-u (hash) u prozoru `windowSeconds`. Vraća true ako je zahtjev dopušten
 * (i bilježi ga), false ako je limit prekoračen. Brojač je u D1 (Workers rate-limiting binding
 * podržava samo prozore od 10 ili 60 sekundi, pa ne odgovara pravilu "5 u 10 minuta").
 */
export async function checkRateLimit(
  db: D1Like,
  ipHash: string,
  nowSeconds: number,
  limit = RATE_LIMIT,
  windowSeconds = RATE_WINDOW_SECONDS,
): Promise<boolean> {
  const since = nowSeconds - windowSeconds;
  await db.prepare('DELETE FROM rate_limit WHERE ts < ?').bind(since).run();
  const row = await db.prepare('SELECT COUNT(*) AS n FROM rate_limit WHERE ip_hash = ? AND ts >= ?').bind(ipHash, since).first<{ n: number }>();
  if ((row?.n ?? 0) >= limit) return false;
  await db.prepare('INSERT INTO rate_limit (ip_hash, ts) VALUES (?, ?)').bind(ipHash, nowSeconds).run();
  return true;
}
