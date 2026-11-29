// E-pošta: tekst + jednostavan HTML (sve što upiše kupac je escapeano) i slanje preko Resend HTTP API-ja.
import { buildingBUnits, site } from '../../data';
import { discountedPrice, formatEUR, formatM2, price } from '../price';
import type { InquiryInput } from './schema';

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Za naslov e-pošte: bez prijeloma retka i predugih vrijednosti. */
const oneLine = (s: string, max = 80): string => s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim().slice(0, max);

export interface UnitInfo {
  unit: string;
  floorLabel: string;
  area: string;
  price: string;
  discounted: string;
}

/** Podaci o stanu i cijene izračunate iz units.json/site.json (nikad ručno upisane). */
export function unitInfo(unit: string): UnitInfo | null {
  const u = buildingBUnits.find((x) => x.unit === unit);
  if (!u) return null;
  return {
    unit: u.unit,
    floorLabel: u.floorLabel,
    area: formatM2(u.area),
    price: formatEUR(price(u.area, site)),
    discounted: formatEUR(discountedPrice(u.area, site)),
  };
}

export interface Mail {
  subject: string;
  text: string;
  html: string;
}

export interface LeadMeta {
  id?: number | undefined;
  createdAt: string;
}

function rows(input: InquiryInput, meta: LeadMeta): [string, string][] {
  const info = unitInfo(input.unit);
  const unitText = info ? `${info.unit} · ${info.floorLabel} · ${info.area}` : input.unit;
  const priceText = info ? `${info.price} (s popustom ${info.discounted})` : '';
  const out: [string, string][] = [
    ['Ime i prezime', input.name],
    ['E-pošta', input.email ?? ''],
    ['Telefon', input.phone ?? ''],
    ['Stan', unitText],
    ['Cijena', priceText],
    ['Najlakše nazvati', input.preferred_time ?? ''],
    ['Razgled zgrade A', input.wants_viewing_a ? 'Da' : 'Ne'],
    ['Jezik stranice', input.lang],
    ['Poruka', input.message ?? ''],
    ['Primljeno', meta.createdAt + (meta.id ? ` (upit #${meta.id})` : '')],
  ];
  return out.filter(([, v]) => v !== '');
}

const table = (r: [string, string][]): string =>
  `<table cellpadding="0" cellspacing="0">${r
    .map(
      ([k, v]) =>
        `<tr><th align="left" valign="top" style="padding:4px 12px 4px 0">${escapeHtml(k)}</th><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
    )
    .join('')}</table>`;

const page = (inner: string): string =>
  `<!doctype html><html lang="hr"><body style="font-family:Arial,sans-serif;font-size:15px;color:#111">${inner}</body></html>`;

/** E-pošta vlasniku. Reply-To postavlja pošiljatelj (e-adresa kupca, ako je upisana). */
export function buildNotification(input: InquiryInput, meta: LeadMeta): Mail {
  const r = rows(input, meta);
  const subject = `Novi upit s weba: ${input.unit} – ${oneLine(input.name, 60)}`;
  const text = ['Novi upit s web stranice (zgrada B, Biograd na Moru)', '', ...r.map(([k, v]) => `${k}: ${v}`)].join('\n');
  const html = page(`<h2 style="margin:0 0 12px">Novi upit s web stranice</h2>${table(r)}`);
  return { subject, text, html };
}

/** Kratka potvrda kupcu (samo kad je SEND_BUYER_COPY=true i kupac je upisao e-adresu). */
export function buildBuyerCopy(input: InquiryInput, meta: LeadMeta): Mail {
  // Bez slobodnog teksta poruke: inače bi bilo tko preko našeg pošiljatelja mogao slati proizvoljan tekst na tuđu adresu.
  const r = rows(input, meta).filter(([k]) => k !== 'Jezik stranice' && k !== 'Primljeno' && k !== 'Poruka');
  const lead = 'Hvala na upitu! Zaprimili smo ga i javit ćemo vam se u najkraćem roku, najčešće unutar 24 sata.';
  const tail = `Ako vam je hitno, nazovite nas na ${site.contact.phone} ili pišite na ${site.contact.email}.`;
  const subject = 'Zaprimili smo vaš upit: MP Premium, zgrada B, Biograd na Moru';
  const text = [`Poštovani/Poštovana ${input.name},`, '', lead, '', 'Sažetak vašeg upita:', ...r.map(([k, v]) => `${k}: ${v}`), '', tail, '', 'MP Premium'].join('\n');
  const html = page(
    `<p>Poštovani/Poštovana ${escapeHtml(input.name)},</p><p>${escapeHtml(lead)}</p><p><strong>Sažetak vašeg upita</strong></p>${table(r)}<p>${escapeHtml(tail)}</p><p>MP Premium</p>`,
  );
  void meta;
  return { subject, text, html };
}

export const DEFAULT_MAIL_FROM = 'MP Premium <onboarding@resend.dev>';

export interface SendArgs {
  apiKey: string;
  from: string;
  to: string;
  replyTo?: string | undefined;
  mail: Mail;
  fetchFn: typeof fetch;
}

/** Resend HTTP API (bez SDK-a). Baca grešku ako slanje ne uspije. */
export async function sendWithResend({ apiKey, from, to, replyTo, mail, fetchFn }: SendArgs): Promise<void> {
  const res = await fetchFn('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text, html: mail.html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    throw new Error(`Resend ${res.status}: ${detail}`);
  }
}
