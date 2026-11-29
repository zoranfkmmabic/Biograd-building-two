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
    '%s: cijena = m² × 4000, popust = m² × 3800',
    (_id, area) => {
      expect(cents(price(area, site))).toBe(cents(area * 4000));
      expect(cents(discountedPrice(area, site))).toBe(cents(area * 3800));
    },
  );

  it('izričite očekivane vrijednosti', () => {
    expect(price(unit('S4').area, site)).toBe(255280);
    expect(price(unit('S5').area, site)).toBe(262200);
    expect(price(unit('S6').area, site)).toBe(255280);
    expect(discountedPrice(unit('S4').area, site)).toBe(242516);
    expect(discountedPrice(unit('S5').area, site)).toBe(249090);
    expect(discountedPrice(unit('S6').area, site)).toBe(242516);
    expect(saving(unit('S5').area, site)).toBe(13110);
  });

  it('formatira iznose i površine u hr-HR', () => {
    expect(formatEUR(255280)).toBe(`255.280${NBSP}€`);
    expect(formatEUR(262200)).toBe(`262.200${NBSP}€`);
    expect(formatEUR(4000)).toBe(`4.000${NBSP}€`);
    expect(formatEUR(200)).toBe(`200${NBSP}€`);
    expect(formatM2(63.82)).toBe(`63,82${NBSP}m²`);
    expect(formatM2(99.08)).toBe(`99,08${NBSP}m²`);
    expect(formatM2(65.5)).toBe(`65,50${NBSP}m²`);
  });
});
