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

  it('zgrada B: prodajne površine su točno one koje je odredio vlasnik', () => {
    const sales = Object.fromEntries(buildingBUnits.map((u) => [u.unit, u.area]));
    expect(sales).toEqual({ S1: 89.22, S2: 83.33, S3: 70.31, S4: 68.27, S5: 70.31, S6: 68.27 });
  });

  it('zgrada B: prostorije i vanjski dijelovi točno prema arhitektonskom projektu', () => {
    const r2 = (n: number) => Math.round(n * 100) / 100;
    const spec: Record<string, { net: number; living: number; out: [string, number, number][] }> = {
      S1: { net: 60.47, living: 25.42, out: [['Natkrivena terasa', 11.26, 0.5], ['Nenatkrivena terasa', 5.14, 0.25]] },
      S2: { net: 59.07, living: 24.02, out: [['Natkrivena terasa', 9.88, 0.5], ['Nenatkrivena terasa', 5.14, 0.25]] },
      S3: { net: 60.47, living: 25.42, out: [['Natkriveni balkon', 9.81, 0.5]] },
      S4: { net: 59.07, living: 24.02, out: [['Natkriveni balkon', 8.51, 0.5]] },
      S5: { net: 60.47, living: 25.42, out: [['Natkriveni balkon', 9.81, 0.5]] },
      S6: { net: 59.07, living: 24.02, out: [['Natkriveni balkon', 8.51, 0.5]] },
    };
    for (const u of buildingBUnits) {
      const s = spec[u.unit]!;
      expect(u.rooms.map((r) => [r.name, r.area])).toEqual([
        ['Ulaz', 5.46], ['WC', 2.75], ['Soba', 10.92], ['Kupaonica', 4.5], ['Soba', 11.42], ['Dnevni prostor', s.living],
      ]);
      expect(u.netArea).toBe(s.net);
      expect(r2(u.rooms.reduce((a, r) => a + r.area, 0))).toBe(s.net);
      expect(u.outdoor.map((o) => [o.name, o.area, o.coefficient])).toEqual(s.out);
    }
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
