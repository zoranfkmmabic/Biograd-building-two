import { describe, expect, it } from 'vitest';
import siteJson from '../../src/data/site.json';
import unitsJson from '../../src/data/units.json';
import faqJson from '../../src/data/faq.json';
import galleryJson from '../../src/data/gallery.json';
import { faqSchema, gallerySchema, siteSchema, UNIT_STATUSES, unitsSchema } from '../../src/data/schema';
import { buildingAUnits, buildingBUnits, site } from '../../src/data';
import { discountedPrice, formatEUR, price } from '../../src/lib/price';

describe('podaci', () => {
  it('prolaze zod shemu', () => {
    expect(siteSchema.safeParse(siteJson).success).toBe(true);
    expect(unitsSchema.safeParse(unitsJson).success).toBe(true);
    expect(faqSchema.safeParse(faqJson).success).toBe(true);
    expect(gallerySchema.safeParse(galleryJson).success).toBe(true);
  });

  it('shema odbija neispravne podatke', () => {
    const bad = structuredClone(unitsJson);
    (bad[3] as { status: string }).status = 'sold';
    expect(unitsSchema.safeParse(bad).success).toBe(false);
    const badSite = structuredClone(siteJson);
    badSite.pricing.pricePerM2 = -1;
    expect(siteSchema.safeParse(badSite).success).toBe(false);
  });

  it('svi statusi su valjani, 6 stanova po zgradi', () => {
    for (const u of [...buildingAUnits, ...buildingBUnits]) expect(UNIT_STATUSES).toContain(u.status);
    expect(buildingBUnits).toHaveLength(6);
    expect(buildingAUnits).toHaveLength(6);
  });

  it('zgrada B: S1–S3 prodano, S4–S6 slobodno; zgrada A sve prodano', () => {
    const st = (id: string) => buildingBUnits.find((u) => u.unit === id)?.status;
    expect(['S1', 'S2', 'S3'].map(st)).toEqual(['prodano', 'prodano', 'prodano']);
    expect(['S4', 'S5', 'S6'].map(st)).toEqual(['slobodno', 'slobodno', 'slobodno']);
    expect(buildingAUnits.every((u) => u.status === 'prodano')).toBe(true);
  });

  it('zgrada B ima dodatni WC, zgrada A nema', () => {
    expect(buildingBUnits.every((u) => u.extraWC)).toBe(true);
    expect(buildingAUnits.every((u) => !u.extraWC)).toBe(true);
  });

  it('FAQ ima 12 pitanja', () => {
    expect(faqJson).toHaveLength(12);
  });

  it('cijene navedene u FAQ odgovaraju izračunatim cijenama', () => {
    const free = buildingBUnits.filter((u) => u.status === 'slobodno');
    const allowed = new Set(
      free.flatMap((u) => [formatEUR(price(u.area, site)), formatEUR(discountedPrice(u.area, site))]),
    );
    allowed.add(formatEUR(site.pricing.pricePerM2));
    allowed.add(formatEUR(site.pricing.earlyDiscountPerM2));
    const text = faqJson.map((f) => f.answer).join(' ');
    const mentioned = text.match(/\d{1,3}(?:\.\d{3})*[  ]€/g) ?? [];
    expect(mentioned.length).toBeGreaterThan(0);
    for (const m of mentioned) expect(allowed, `FAQ spominje ${m}`).toContain(m.replace(' ', ' '));
    expect(text).not.toMatch(/1\. mjesto/);
  });
});
