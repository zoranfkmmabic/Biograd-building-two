// Provjera upita (isti zod shema za sve). Poruke su na hrvatskom jer se prikazuju kupcu.
import { z } from 'zod';

export const UNIT_CHOICES = ['S4', 'S5', 'S6', 'Nisam siguran'] as const;
export const MAX_BODY_BYTES = 10 * 1024;

const trimmed = (max: number, msgMax: string) => z.string().trim().max(max, msgMax);
const emptyToUndef = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

const digits = (s: string) => s.replace(/\D/g, '');

// Kontrolni znakovi (i Unicode prijelomi retka) nemaju mjesto u jednorednim poljima (ime, vrijeme);
// u poruci su dopušteni samo \t, \n i \r.
const SINGLE_LINE_BAD = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
const MULTI_LINE_BAD = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029]/;
const clean = (re: RegExp) => (s: string) => !re.test(s);

export const inquirySchema = z
  .object({
    name: z
      .string({ error: 'Upišite ime i prezime.' })
      .trim()
      .min(2, 'Upišite ime i prezime (najmanje 2 znaka).')
      .max(100, 'Ime je predugo (najviše 100 znakova).')
      .refine(clean(SINGLE_LINE_BAD), 'Ime sadrži nedopuštene znakove.'),
    email: z.preprocess(emptyToUndef, z.email('Upišite ispravnu adresu e-pošte.').max(254, 'E-adresa je preduga.').optional()),
    phone: z.preprocess(
      emptyToUndef,
      z
        .string()
        .trim()
        .max(30, 'Telefonski broj je predug.')
        .regex(/^\+?[0-9 ()./-]+$/, 'Upišite ispravan telefonski broj.')
        .refine((s) => digits(s).length >= 6 && digits(s).length <= 15, 'Upišite ispravan telefonski broj.')
        .optional(),
    ),
    unit: z.enum(UNIT_CHOICES, { error: 'Odaberite stan.' }),
    preferred_time: z.preprocess(
      emptyToUndef,
      trimmed(100, 'Predugo (najviše 100 znakova).').refine(clean(SINGLE_LINE_BAD), 'Nedopušteni znakovi.').optional(),
    ),
    message: z.preprocess(
      emptyToUndef,
      trimmed(2000, 'Poruka je preduga (najviše 2000 znakova).').refine(clean(MULTI_LINE_BAD), 'Poruka sadrži nedopuštene znakove.').optional(),
    ),
    wants_viewing_a: z.boolean({ error: 'Neispravna vrijednost.' }).default(false),
    consent: z.literal(true, { error: 'Potrebna je privola za obradu podataka.' }),
    lang: z.enum(['hr', 'en', 'de']).default('hr'),
    // Zamka za botove: ljudi je ne vide, pa mora biti prazna.
    website: z.string().max(200).optional().default(''),
    turnstile_token: z
      .string({ error: 'Potvrdite da niste robot.' })
      .min(1, 'Potvrdite da niste robot.')
      .max(2048, 'Neispravna provjera.'),
  })
  .refine((v) => v.email !== undefined || v.phone !== undefined, {
    message: 'Upišite e-adresu ili telefonski broj.',
    path: ['email'],
  });

export type InquiryInput = z.infer<typeof inquirySchema>;

/** Prva greška kao { field, error } za JSON odgovor. */
export function firstIssue(err: z.ZodError): { field: string; error: string } {
  const i = err.issues[0];
  return { field: String(i?.path[0] ?? 'form'), error: i?.message ?? 'Neispravan upit.' };
}
