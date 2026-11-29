import { describe, expect, it, vi } from 'vitest';
import { handleInquiry, type InquiryEnv } from '../../src/lib/inquiry/handler';
import { fakeD1, validBody } from './helpers';

const SITE = 'https://mp-premium-biograd.mp-premium.workers.dev';
const silent = { error: vi.fn(), warn: vi.fn() };

function req(body: unknown, headers: Record<string, string> = {}, raw?: string): Request {
  return new Request(`${SITE}/api/inquiry`, {
    method: 'POST',
    headers: { origin: SITE, 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'UA/1', ...headers },
    body: raw ?? JSON.stringify(body),
  });
}

/** fetch koji simulira Turnstile i Resend; bilježi redoslijed poziva. */
function makeFetch(opts: { turnstile?: boolean; resendStatus?: number; turnstileThrows?: boolean; hostname?: string } = {}) {
  const order: string[] = [];
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    order.push(u);
    if (u.includes('siteverify')) {
      if (opts.turnstileThrows) throw new Error('mreža');
      return new Response(JSON.stringify({ success: opts.turnstile ?? true, hostname: opts.hostname ?? 'mp-premium-biograd.mp-premium.workers.dev' }), { status: 200 });
    }
    if (u.includes('api.resend.com')) return new Response('{}', { status: opts.resendStatus ?? 200 });
    throw new Error(`neočekivan fetch ${u} ${String(init?.method)}`);
  });
  return { f: f as unknown as typeof fetch, mock: f, order };
}

const baseEnv = (over: Partial<InquiryEnv> = {}): InquiryEnv => ({
  SITE_URL: SITE,
  TURNSTILE_SECRET: 'sec',
  RESEND_API_KEY: 're_test',
  NOTIFY_EMAIL: 'owner@example.com',
  IP_SALT: 'salt',
  ...over,
});

const json = async (r: Response) => (await r.json()) as { ok: boolean; error?: string; field?: string };

describe('handleInquiry', () => {
  it('uspjeh: sprema u D1 PRIJE slanja e-pošte, šalje e-poštu, email_status=sent', async () => {
    const { db, calls, leads } = fakeD1();
    const { f, order } = makeFetch();
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(200);
    expect(await json(res)).toEqual({ ok: true });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');

    const insertIdx = calls.findIndex((c) => c.sql.startsWith('INSERT INTO leads'));
    expect(insertIdx).toBeGreaterThanOrEqual(0);
    expect(order.filter((u) => u.includes('resend'))).toHaveLength(1); // bez kopije kupcu
    const update = calls.find((c) => c.sql.startsWith('UPDATE leads'));
    expect(update?.args).toEqual(['sent', 1]);
    expect(calls.indexOf(update!)).toBeGreaterThan(insertIdx);

    const row = leads[0]!;
    expect(row).toContain('Ana Horvat');
    expect(row).toContain('S5');
    // sirova IP se ne sprema, samo hash
    expect(JSON.stringify(row)).not.toContain('203.0.113.7');
    expect(row.some((v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v))).toBe(true);
  });

  it('INSERT se događa prije prvog poziva Resenda (redoslijed)', async () => {
    const events: string[] = [];
    const { db } = fakeD1();
    const orig = db.prepare.bind(db);
    db.prepare = (sql: string) => {
      if (sql.startsWith('INSERT INTO leads')) events.push('d1-insert');
      return orig(sql);
    };
    const f = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes('resend')) events.push('resend');
      return new Response(JSON.stringify({ success: true, hostname: 'mp-premium-biograd.mp-premium.workers.dev' }), { status: 200 });
    });
    await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f as unknown as typeof fetch, log: silent });
    expect(events).toEqual(['d1-insert', 'resend']);
  });

  it('Turnstile: šalje secret, token i remoteip', async () => {
    const { db } = fakeD1();
    const { f, mock } = makeFetch();
    await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    const call = mock.mock.calls.find(([u]) => String(u).includes('siteverify'))!;
    const body = String((call[1] as RequestInit).body);
    expect(body).toContain('secret=sec');
    expect(body).toContain('response=tok');
    expect(body).toContain('remoteip=203.0.113.7');
  });

  it('Turnstile ne prolazi: 400, ništa se ne sprema ni šalje', async () => {
    const { db, leads } = fakeD1();
    const { f, order } = makeFetch({ turnstile: false });
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(400);
    const b = await json(res);
    expect(b.ok).toBe(false);
    expect(b.field).toBe('turnstile');
    expect(leads).toHaveLength(0);
    expect(order.some((u) => u.includes('resend'))).toBe(false);
  });

  it('Turnstile nedostupan: greška, ništa se ne sprema', async () => {
    const { db, leads } = fakeD1();
    const { f } = makeFetch({ turnstileThrows: true });
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(502);
    expect(leads).toHaveLength(0);
  });

  it('Resend ne uspije: korisnik svejedno dobiva ok:true, upit je u D1, email_status=failed, greška u logu', async () => {
    const { db, calls, leads } = fakeD1();
    const { f } = makeFetch({ resendStatus: 500 });
    const log = { error: vi.fn(), warn: vi.fn() };
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log });
    expect(await json(res)).toEqual({ ok: true });
    expect(leads).toHaveLength(1);
    expect(calls.find((c) => c.sql.startsWith('UPDATE leads'))?.args).toEqual(['failed', 1]);
    expect(log.error).toHaveBeenCalled();
  });

  it('bez RESEND_API_KEY: spremljeno, email_status=skipped, ok:true', async () => {
    const { db, calls } = fakeD1();
    const { f } = makeFetch();
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db, RESEND_API_KEY: undefined }), { fetchFn: f, log: silent });
    expect(await json(res)).toEqual({ ok: true });
    expect(calls.find((c) => c.sql.startsWith('UPDATE leads'))?.args).toEqual(['skipped', 1]);
  });

  it('D1 ne radi, e-pošta radi: ok:true (upit je barem u e-pošti)', async () => {
    const { db } = fakeD1({ failInsertLeads: true });
    const { f, order } = makeFetch();
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(await json(res)).toEqual({ ok: true });
    expect(order.some((u) => u.includes('resend'))).toBe(true);
  });

  it('i D1 i e-pošta ne rade: ne lažemo korisniku, nudimo kontakt', async () => {
    const { db } = fakeD1({ failInsertLeads: true });
    const { f } = makeFetch({ resendStatus: 500 });
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(500);
    const b = await json(res);
    expect(b.ok).toBe(false);
    expect(b.error).toContain('info@mp-premium.com');
  });

  it('SEND_BUYER_COPY=true šalje i kupcu; false/izostavljeno ne šalje', async () => {
    const on = makeFetch();
    await handleInquiry(req(validBody), baseEnv({ DB: fakeD1().db, SEND_BUYER_COPY: 'true' }), { fetchFn: on.f, log: silent });
    const sentTo = on.mock.mock.calls
      .filter(([u]) => String(u).includes('resend'))
      .map(([, i]) => JSON.parse(String((i as RequestInit).body)).to[0]);
    expect(sentTo).toEqual(['owner@example.com', 'ana@example.com']);

    const off = makeFetch();
    await handleInquiry(req(validBody), baseEnv({ DB: fakeD1().db, SEND_BUYER_COPY: 'false' }), { fetchFn: off.f, log: silent });
    expect(off.order.filter((u) => u.includes('resend'))).toHaveLength(1);
  });

  it('buyer copy se ne šalje ako kupac nije upisao e-adresu', async () => {
    const on = makeFetch();
    await handleInquiry(req({ ...validBody, email: '', phone: '+385 91 111 2222' }), baseEnv({ DB: fakeD1().db, SEND_BUYER_COPY: 'true' }), { fetchFn: on.f, log: silent });
    expect(on.order.filter((u) => u.includes('resend'))).toHaveLength(1);
  });

  it('reply_to je e-adresa kupca', async () => {
    const m = makeFetch();
    await handleInquiry(req(validBody), baseEnv({ DB: fakeD1().db }), { fetchFn: m.f, log: silent });
    const call = m.mock.mock.calls.find(([u]) => String(u).includes('resend'))!;
    expect(JSON.parse(String((call[1] as RequestInit).body)).reply_to).toBe('ana@example.com');
  });

  it('honeypot popunjen: tiho ok:true, ništa se ne sprema ni šalje', async () => {
    const { db, leads } = fakeD1();
    const { f, order } = makeFetch();
    const res = await handleInquiry(req({ ...validBody, website: 'http://spam.example' }), baseEnv({ DB: db }), { fetchFn: f, log: silent });
    expect(await json(res)).toEqual({ ok: true });
    expect(leads).toHaveLength(0);
    expect(order).toHaveLength(0);
  });

  it('neispravan Origin: 403, bez ikakvih poziva', async () => {
    const { db, calls } = fakeD1();
    const { f, order } = makeFetch();
    for (const origin of ['https://evil.example', undefined]) {
      const headers: Record<string, string> = origin ? { origin } : {};
      const r = new Request(`${SITE}/api/inquiry`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(validBody) });
      const res = await handleInquiry(r, baseEnv({ DB: db }), { fetchFn: f, log: silent });
      expect(res.status).toBe(403);
    }
    expect(calls).toHaveLength(0);
    expect(order).toHaveLength(0);
  });

  it('tijelo veće od 10 KB: 413', async () => {
    const { f } = makeFetch();
    const res = await handleInquiry(req({ ...validBody, message: 'x'.repeat(11 * 1024) }), baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(413);
    // i bez Content-Length zaglavlja (stvarna duljina se provjerava)
    const res2 = await handleInquiry(req(null, {}, 'x'.repeat(11 * 1024)), baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent });
    expect(res2.status).toBe(413);
  });

  it('neispravan JSON i krivi content-type', async () => {
    const { f } = makeFetch();
    expect((await handleInquiry(req(null, {}, '{nije json'), baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent })).status).toBe(400);
    expect((await handleInquiry(req(validBody, { 'content-type': 'text/plain' }), baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent })).status).toBe(415);
  });

  it('validacija: hrvatska poruka i polje; bez privole 400', async () => {
    const { f, order } = makeFetch();
    const res = await handleInquiry(req({ ...validBody, consent: false }), baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(400);
    const b = await json(res);
    expect(b.field).toBe('consent');
    expect(b.error).toMatch(/privola/i);
    expect(order).toHaveLength(0);
  });

  it('ograničenje: 6. upit u 10 minuta dobiva 429', async () => {
    const { db } = fakeD1();
    const { f } = makeFetch();
    const env = baseEnv({ DB: db });
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await handleInquiry(req(validBody), env, { fetchFn: f, log: silent })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it('bez D1 veze (pregled) upit ide samo e-poštom', async () => {
    const { f, order } = makeFetch();
    const res = await handleInquiry(req(validBody), baseEnv(), { fetchFn: f, log: silent });
    expect(await json(res)).toEqual({ ok: true });
    expect(order.some((u) => u.includes('resend'))).toBe(true);
  });

  it('bez TURNSTILE_SECRET: 500 s kontaktom', async () => {
    const { f } = makeFetch();
    const res = await handleInquiry(req(validBody), baseEnv({ DB: fakeD1().db, TURNSTILE_SECRET: undefined }), { fetchFn: f, log: silent });
    expect(res.status).toBe(500);
  });

  it('Turnstile: token riješen na tuđem hostnameu se odbija (pravi ključ); probni ključ ne provjerava hostname', async () => {
    const { db, leads } = fakeD1();
    const bad = makeFetch({ hostname: 'evil.example' });
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db }), { fetchFn: bad.f, log: silent });
    expect(res.status).toBe(400);
    expect((await json(res)).field).toBe('turnstile');
    expect(leads).toHaveLength(0);

    const test = makeFetch({ hostname: 'example.com' });
    const ok = await handleInquiry(req(validBody), baseEnv({ DB: fakeD1().db, TURNSTILE_SECRET: '1x0000000000000000000000000000000AA' }), { fetchFn: test.f, log: silent });
    expect(ok.status).toBe(200);
  });

  it('bez IP_SALT: upozorenje u logu, hash IP-a se ne sprema uz upit (ograničenje i dalje radi)', async () => {
    const { db, leads, rate } = fakeD1();
    const { f } = makeFetch();
    const log = { error: vi.fn(), warn: vi.fn() };
    const res = await handleInquiry(req(validBody), baseEnv({ DB: db, IP_SALT: undefined }), { fetchFn: f, log });
    expect(res.status).toBe(200);
    expect(log.warn.mock.calls.some(([m]) => String(m).includes('IP_SALT'))).toBe(true);
    expect(leads[0]!.some((v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v))).toBe(false);
    expect(rate).toHaveLength(1);
  });

  it('tijelo bez Content-Length (stream) veće od 10 KB: 413 bez čitanja do kraja', async () => {
    const { f } = makeFetch();
    const chunk = new TextEncoder().encode('x'.repeat(4096));
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled++;
        if (pulled > 1000) c.close();
        else c.enqueue(chunk);
      },
    });
    const r = new Request(`${SITE}/api/inquiry`, {
      method: 'POST',
      headers: { origin: SITE, 'content-type': 'application/json' },
      body: stream,
      duplex: 'half',
    } as RequestInit);
    const res = await handleInquiry(r, baseEnv({ DB: fakeD1().db }), { fetchFn: f, log: silent });
    expect(res.status).toBe(413);
    expect(pulled).toBeLessThan(10);
  });

  it('GET nije dopušten', async () => {
    const res = await handleInquiry(new Request(`${SITE}/api/inquiry`), baseEnv(), { log: silent });
    expect(res.status).toBe(405);
  });
});
