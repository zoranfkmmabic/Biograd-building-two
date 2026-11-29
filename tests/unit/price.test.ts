import { describe, expect, it } from 'vitest';
import { buildingBUnits, site } from '../../src/data';
import { discountedPrice, formatEUR, formatM2, price, saving } from '../../src/lib/price';

const NBSP = ' ';
const cents = (n: number) => Math.round(n * 100);
const unit = (id: string) => {
  const u = buildingBUnits.find((x) => x.unit === id);
  if (!u) throw new Error(`Nema stana ${id}`);
  return u;
};

describe('cijene zgrade B', () => {
  it.each(buildingBUnits.map((u) => [u.unit, u.area] as const))(
    '%s: cijena = prodajna m² × 3900, popust = m² × 3800',
    (_id, area) => {
      expect(cents(price(area, site))).toBe(cents(area * 3900));
      expect(cents(discountedPrice(area, site))).toBe(cents(area * 3800));
    },
  );

  it('postavke cijene: 3.900 €/m², popust 100 €/m²', () => {
    expect(site.pricing.pricePerM2).toBe(3900);
    expect(site.pricing.earlyDiscountPerM2).toBe(100);
  });

  it('izričite očekivane vrijednosti', () => {
    expect(price(unit('S4').area, site)).toBe(266253);
    expect(price(unit('S5').area, site)).toBe(274209);
    expect(price(unit('S6').area, site)).toBe(266253);
    expect(discountedPrice(unit('S4').area, site)).toBe(259426);
    expect(discountedPrice(unit('S5').area, site)).toBe(267178);
    expect(discountedPrice(unit('S6').area, site)).toBe(259426);
    expect(saving(unit('S5').area, site)).toBe(7031);
  });

  it('formatira iznose i površine u hr-HR', () => {
    expect(formatEUR(266253)).toBe(`266.253${NBSP}€`);
    expect(formatEUR(274209)).toBe(`274.209${NBSP}€`);
    expect(formatEUR(3900)).toBe(`3.900${NBSP}€`);
    expect(formatEUR(100)).toBe(`100${NBSP}€`);
    expect(formatM2(68.27)).toBe(`68,27${NBSP}m²`);
    expect(formatM2(89.22)).toBe(`89,22${NBSP}m²`);
    expect(formatM2(65.5)).toBe(`65,50${NBSP}m²`);
  });
});
