// POST /api/inquiry: logika bez ovisnosti o Cloudflareu (env i fetch se predaju, pa se lako testira).
// Redoslijed: Origin -> ograničenje -> veličina/JSON -> provjera polja -> honeypot -> Turnstile -> D1 -> e-pošta.
// Upit se NIKAD ne gubi: prvo ide u bazu; ako e-pošta ne uspije, korisnik svejedno dobiva uspjeh, a greška se zapisuje u log.
import { DEFAULT_MAIL_FROM, buildBuyerCopy, buildNotification, sendWithResend } from './email';
import { MAX_BODY_BYTES, firstIssue, inquirySchema, type InquiryInput } from './schema';
import { checkRateLimit, hashIp, isAllowedOrigin, isAllowedTurnstileHostname, isTurnstileTestSecret, type D1Like } from './security';

export interface InquiryEnv {
  DB?: D1Like | undefined;
  SITE_URL: string;
  TURNSTILE_SECRET?: string | undefined;
  RESEND_API_KEY?: string | undefined;
  NOTIFY_EMAIL?: string | undefined;
  MAIL_FROM?: string | undefined;
  SEND_BUYER_COPY?: string | undefined;
  IP_SALT?: string | undefined;
}

export interface InquiryDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
  log?: Pick<Console, 'error' | 'warn'>;
}

const FALLBACK = 'Javite nam se na info@mp-premium.com ili telefonom.';

export const API_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

function json(body: { ok: true } | { ok: false; error: string; field?: string }, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...API_HEADERS, ...extra } });
}
const fail = (status: number, error: string, field?: string, extra?: Record<string, string>) =>
  json({ ok: false, error, ...(field ? { field } : {}) }, status, extra);

/**
 * Provjera Turnstile tokena na poslužitelju. Token je jednokratan (Cloudflare odbija ponovljeni token:
 * "timeout-or-duplicate"). Uz pravi ključ provjerava se i hostname na kojem je widget riješen.
 * Baca grešku ako Cloudflare nije dostupan (pozivatelj tada odbija upit: fail closed).
 */
export async function verifyTurnstile(
  secret: string,
  token: string,
  ip: string | null,
  fetchFn: typeof fetch,
  siteUrl?: string,
): Promise<boolean> {
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Turnstile HTTP ${res.status}`);
  const data = (await res.json()) as { success?: boolean; hostname?: string };
  if (data.success !== true) return false;
  if (siteUrl && !isTurnstileTestSecret(secret)) return isAllowedTurnstileHostname(data.hostname, siteUrl);
  return true;
}

const trunc = (s: string | null, n: number) => (s ? s.slice(0, n) : null);

const TOO_BIG = { ok: false, status: 413, error: 'Upit je prevelik.' } as const;

async function readBody(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; status: number; error: string }> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return TOO_BIG;
  // Čitamo najviše MAX_BODY_BYTES (+1) i prekidamo: ni tijelo bez Content-Length ne može zauzeti memoriju.
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return TOO_BIG;
      }
      chunks.push(value);
    }
  }
  const raw = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) {
    raw.set(c, off);
    off += c.byteLength;
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(raw)) };
  } catch {
    return { ok: false, status: 400, error: 'Neispravan upit.' };
  }
}

async function storeLead(db: D1Like, input: InquiryInput, extra: { createdAt: string; ipHash: string | null; userAgent: string | null }): Promise<number | undefined> {
  const contact = input.email ?? input.phone ?? '';
  const res = await db
    .prepare(
      'INSERT INTO leads (created_at, name, contact, email, phone, unit, preferred_time, message, wants_viewing_a, consent_at, lang, ip_hash, user_agent, email_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(
      extra.createdAt,
      input.name,
      contact,
      input.email ?? null,
      input.phone ?? null,
      input.unit,
      input.preferred_time ?? null,
      input.message ?? null,
      input.wants_viewing_a ? 1 : 0,
      extra.createdAt,
      input.lang,
      extra.ipHash,
      trunc(extra.userAgent, 200),
      'pending',
    )
    .run();
  return res.meta?.last_row_id;
}

export async function handleInquiry(request: Request, env: InquiryEnv, deps: InquiryDeps = {}): Promise<Response> {
  const fetchFn = deps.fetchFn ?? fetch;
  const log = deps.log ?? console;
  const now = (deps.now ?? (() => new Date()))();

  if (request.method !== 'POST') return fail(405, 'Metoda nije dopuštena.', undefined, { allow: 'POST' });

  if (!isAllowedOrigin(request.headers.get('origin'), env.SITE_URL, request.url)) {
    log.warn('[inquiry] odbijen Origin:', request.headers.get('origin'));
    return fail(403, 'Zahtjev nije dopušten.');
  }

  const ct = request.headers.get('content-type') ?? '';
  if (!ct.toLowerCase().startsWith('application/json')) return fail(415, 'Neispravan upit.');

  const ip = request.headers.get('cf-connecting-ip');
  const ipHash = ip ? await hashIp(ip, env.IP_SALT ?? '', now) : null;
  // Bez tajne soli hash IP-a bi se dao vratiti u IP (IPv4 je malen prostor): koristi se samo za ograničenje
  // (kratkotrajno, briše se nakon 10 min), a uz upit se NE sprema.
  if (!env.IP_SALT) log.warn('[inquiry] IP_SALT nije postavljen: hash IP-a se ne sprema uz upit. Postavite tajnu IP_SALT.');
  const storedIpHash = env.IP_SALT ? ipHash : null;

  // Ograničenje: ako brojač zakaže (ili nema baze), ne blokiramo kupca.
  if (env.DB && ipHash) {
    try {
      if (!(await checkRateLimit(env.DB, ipHash, Math.floor(now.getTime() / 1000)))) {
        return fail(429, `Previše upita u kratkom vremenu. Pokušajte ponovno za nekoliko minuta ili nas nazovite. ${FALLBACK}`, undefined, { 'retry-after': '600' });
      }
    } catch (err) {
      log.error('[inquiry] ograničenje nije provjereno:', err);
    }
  }

  const body = await readBody(request);
  if (!body.ok) return fail(body.status, body.error);

  const parsed = inquirySchema.safeParse(body.value);
  if (!parsed.success) {
    const { field, error } = firstIssue(parsed.error);
    return fail(400, error, field);
  }
  const input = parsed.data;

  // Honeypot: botovi popune skriveno polje. Tiho vraćamo uspjeh i ništa ne spremamo.
  if (input.website !== '') {
    log.warn('[inquiry] honeypot popunjen, odbačeno');
    return json({ ok: true });
  }

  if (!env.TURNSTILE_SECRET) {
    log.error('[inquiry] TURNSTILE_SECRET nije postavljen');
    return fail(500, `Obrazac trenutno ne radi. ${FALLBACK}`);
  }
  try {
    const human = await verifyTurnstile(env.TURNSTILE_SECRET, input.turnstile_token, ip, fetchFn, env.SITE_URL);
    if (!human) return fail(400, 'Provjera da niste robot nije uspjela. Pokušajte ponovno.', 'turnstile');
  } catch (err) {
    log.error('[inquiry] Turnstile nedostupan:', err);
    return fail(502, `Provjera trenutno nije dostupna. Pokušajte ponovno ili nas kontaktirajte. ${FALLBACK}`, 'turnstile');
  }

  // 1) Prvo baza: upit se ne smije izgubiti.
  const createdAt = now.toISOString();
  let leadId: number | undefined;
  let stored = false;
  if (env.DB) {
    try {
      leadId = await storeLead(env.DB, input, { createdAt, ipHash: storedIpHash, userAgent: request.headers.get('user-agent') });
      stored = true;
    } catch (err) {
      log.error('[inquiry] spremanje u D1 nije uspjelo:', err);
    }
  } else {
    log.warn('[inquiry] nema D1 veze (DB); upit se samo šalje e-poštom');
  }

  // 2) Zatim e-pošta. Greška ovdje nikad ne mijenja odgovor korisniku ako je upit spremljen.
  let emailStatus: 'sent' | 'failed' | 'skipped' = 'skipped';
  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    const from = env.MAIL_FROM || DEFAULT_MAIL_FROM;
    const meta = { id: leadId, createdAt };
    try {
      await sendWithResend({ apiKey: env.RESEND_API_KEY, from, to: env.NOTIFY_EMAIL, replyTo: input.email, mail: buildNotification(input, meta), fetchFn });
      emailStatus = 'sent';
    } catch (err) {
      emailStatus = 'failed';
      log.error('[inquiry] slanje e-pošte vlasniku nije uspjelo:', err);
    }
    if (env.SEND_BUYER_COPY === 'true' && input.email) {
      try {
        await sendWithResend({ apiKey: env.RESEND_API_KEY, from, to: input.email, mail: buildBuyerCopy(input, meta), fetchFn });
      } catch (err) {
        log.error('[inquiry] slanje potvrde kupcu nije uspjelo:', err);
      }
    }
  } else {
    log.warn('[inquiry] RESEND_API_KEY ili NOTIFY_EMAIL nije postavljen; e-pošta preskočena');
  }

  if (env.DB && stored && leadId !== undefined) {
    try {
      await env.DB.prepare('UPDATE leads SET email_status = ? WHERE id = ?').bind(emailStatus, leadId).run();
    } catch (err) {
      log.error('[inquiry] ažuriranje email_status nije uspjelo:', err);
    }
  }

  // Uspjeh samo ako je upit negdje sigurno završio (baza ili e-pošta).
  if (!stored && emailStatus !== 'sent') {
    log.error('[inquiry] UPIT NIJE SPREMLJEN NI POSLAN', { unit: input.unit });
    return fail(500, `Upit nažalost nismo uspjeli zaprimiti. ${FALLBACK}`);
  }
  return json({ ok: true });
}
