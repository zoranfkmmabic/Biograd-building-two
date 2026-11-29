import { describe, expect, it, vi } from 'vitest';
import { buildBuyerCopy, buildNotification, escapeHtml, sendWithResend, unitInfo } from '../../src/lib/inquiry/email';
import { inquirySchema } from '../../src/lib/inquiry/schema';
import { validBody } from './helpers';

const input = (o: Record<string, unknown> = {}) => inquirySchema.parse({ ...validBody, ...o });
const meta = { id: 7, createdAt: '2026-12-01T10:00:00.000Z' };

describe('e-pošta', () => {
  it('escapeHtml', () => {
    expect(escapeHtml(`<script>alert("x")&'</script>`)).toBe('&lt;script&gt;alert(&quot;x&quot;)&amp;&#39;&lt;/script&gt;');
  });
  it('HTML escapea sav unos kupca, tekst ga ne mijenja', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const m = buildNotification(input({ name: evil, message: `${evil}\n"</td>`, preferred_time: evil }), meta);
    expect(m.html).not.toContain('<img');
    expect(m.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(m.text).toContain(evil);
  });
  it('naslov nema prijelome retka', () => {
    // Shema ovo već odbija; ovdje se provjerava sama e-pošta (obrana u dubinu).
    const m = buildNotification({ ...input(), name: 'Ana\r\nBcc: x@y.z' }, meta);
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
  it('sadrži sve podatke i cijenu izračunatu iz podataka', () => {
    const u = unitInfo('S5');
    expect(u).not.toBeNull();
    const m = buildNotification(input(), meta);
    for (const part of ['Ana Horvat', 'ana@example.com', 'S5', u!.price, u!.discounted, 'ujutro', 'Zanima me S5.', 'Da', '#7']) {
      expect(m.text).toContain(part);
    }
  });
  it('"Nisam siguran" nema cijene; telefon se prikazuje kad nema e-adrese', () => {
    const m = buildNotification(input({ unit: 'Nisam siguran', email: '', phone: '+385 91 111 2222' }), meta);
    expect(m.text).not.toContain('Cijena');
    expect(m.text).toContain('+385 91 111 2222');
    expect(m.text).not.toContain('E-pošta:');
  });
  it('potvrda kupcu je na hrvatskom i bez internih podataka', () => {
    const m = buildBuyerCopy(input(), meta);
    expect(m.text).toContain('unutar 24 sata');
    expect(m.text).toContain('Ana Horvat');
    expect(m.text).not.toContain('Jezik');
  });
  it('potvrda kupcu ne sadrži slobodni tekst poruke (nema slanja proizvoljnog teksta na tuđu adresu)', () => {
    const m = buildBuyerCopy(input({ message: 'Posjetite http://phish.example' }), meta);
    expect(m.text).not.toContain('phish');
    expect(m.html).not.toContain('phish');
  });
  it('naslov nema Unicode prijeloma ni kontrolnih znakova', () => {
    const m = buildNotification({ ...input(), name: 'Ana\u2028\u2029\u0085\u0000B' }, meta);
    expect(m.subject).not.toMatch(/[\u0000-\u001f\u0085\u2028\u2029]/);
  });
  it('sendWithResend šalje Bearer, reply_to i baca grešku na non-2xx', async () => {
    const f = vi.fn(async (..._a: unknown[]) => new Response('{"id":"1"}', { status: 200 }));
    await sendWithResend({ apiKey: 're_x', from: 'a <a@b.c>', to: 'o@b.c', replyTo: 'k@b.c', mail: { subject: 's', text: 't', html: 'h' }, fetchFn: f as unknown as typeof fetch });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>)['authorization']).toBe('Bearer re_x');
    expect(JSON.parse(String(init.body))).toMatchObject({ to: ['o@b.c'], reply_to: 'k@b.c', from: 'a <a@b.c>' });
    const bad = vi.fn(async () => new Response('nope', { status: 403 }));
    await expect(
      sendWithResend({ apiKey: 'k', from: 'f', to: 't', mail: { subject: 's', text: 't', html: 'h' }, fetchFn: bad as unknown as typeof fetch }),
    ).rejects.toThrow(/403/);
  });
});
