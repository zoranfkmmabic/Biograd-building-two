import { describe, expect, it } from 'vitest';
import { inquirySchema } from '../../src/lib/inquiry/schema';
import { validBody } from './helpers';

const parse = (o: Record<string, unknown>) => inquirySchema.safeParse({ ...validBody, ...o });
const fieldOf = (r: ReturnType<typeof parse>) => (r.success ? null : String(r.error.issues[0]?.path[0]));

describe('inquirySchema', () => {
  it('prihvaća ispravan upit', () => {
    expect(parse({}).success).toBe(true);
  });
  it('ime: 2 do 100 znakova', () => {
    expect(fieldOf(parse({ name: 'A' }))).toBe('name');
    expect(fieldOf(parse({ name: ' A ' }))).toBe('name');
    expect(parse({ name: 'Ab' }).success).toBe(true);
    expect(parse({ name: 'x'.repeat(100) }).success).toBe(true);
    expect(fieldOf(parse({ name: 'x'.repeat(101) }))).toBe('name');
  });
  it('treba e-adresu ili telefon', () => {
    expect(parse({ email: '', phone: '' }).success).toBe(false);
    expect(parse({ email: '', phone: '+385 91 947 5006' }).success).toBe(true);
    expect(parse({ email: 'a@b.hr', phone: '' }).success).toBe(true);
  });
  it('odbija neispravnu e-adresu i telefon', () => {
    expect(fieldOf(parse({ email: 'nije-mail' }))).toBe('email');
    expect(fieldOf(parse({ email: '', phone: 'abc' }))).toBe('phone');
    expect(fieldOf(parse({ email: '', phone: '123' }))).toBe('phone');
  });
  it('stan mora biti S4, S5, S6 ili "Nisam siguran"', () => {
    for (const u of ['S4', 'S5', 'S6', 'Nisam siguran']) expect(parse({ unit: u }).success).toBe(true);
    for (const u of ['S1', 'S7', '', 'x']) expect(fieldOf(parse({ unit: u }))).toBe('unit');
  });
  it('poruka najviše 2000, vrijeme najviše 100 znakova', () => {
    expect(parse({ message: 'x'.repeat(2000) }).success).toBe(true);
    expect(fieldOf(parse({ message: 'x'.repeat(2001) }))).toBe('message');
    expect(fieldOf(parse({ preferred_time: 'x'.repeat(101) }))).toBe('preferred_time');
  });
  it('privola mora biti true', () => {
    expect(fieldOf(parse({ consent: false }))).toBe('consent');
    expect(fieldOf(parse({ consent: 'true' }))).toBe('consent');
    expect(fieldOf(parse({ consent: undefined }))).toBe('consent');
  });
  it('wants_viewing_a mora biti boolean', () => {
    expect(fieldOf(parse({ wants_viewing_a: 'da' }))).toBe('wants_viewing_a');
  });
  it('odbija kontrolne znakove i Unicode prijelome u imenu i vremenu; poruka smije imati nove retke', () => {
    for (const name of ['Ana\r\nBcc: x@y.z', 'Ana\u0000', 'Ana\u2028B', 'Ana\u0085B']) expect(fieldOf(parse({ name }))).toBe('name');
    expect(fieldOf(parse({ preferred_time: 'ujutro\nX' }))).toBe('preferred_time');
    expect(parse({ message: 'Redak 1\r\nRedak 2\tkraj' }).success).toBe(true);
    expect(fieldOf(parse({ message: 'a\u0007b' }))).toBe('message');
  });
  it('treba Turnstile token', () => {
    expect(fieldOf(parse({ turnstile_token: '' }))).toBe('turnstile_token');
  });
});
