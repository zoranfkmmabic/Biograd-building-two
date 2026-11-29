import { describe, expect, it } from 'vitest';
import { buildingBUnits } from '../../src/data';
import { unitSchema } from '../../src/data/schema';
import { areaBreakdown } from '../../src/lib/areas';

const cents = (n: number) => Math.round(n * 100);

describe('areaBreakdown (udio u parkingu i okolišu)', () => {
  it('izračunava očekivane vrijednosti po stanu', () => {
    const got = Object.fromEntries(
      buildingBUnits.map((u) => {
        const b = areaBreakdown(u);
        return [u.unit, [b.weightedOutdoor, b.projectSum, b.shareParkingSurroundings]];
      }),
    );
    expect(got).toEqual({
      S1: [6.91, 67.38, 21.84],
      S2: [6.22, 65.29, 18.04],
      S3: [4.9, 65.37, 4.94],
      S4: [4.26, 63.33, 4.94],
      S5: [4.9, 65.37, 4.94],
      S6: [4.26, 63.33, 4.94],
    });
  });

  it('udio nije negativan i projektni zbroj + udio = prodajna površina', () => {
    for (const u of buildingBUnits) {
      const b = areaBreakdown(u);
      expect(b.shareParkingSurroundings).toBeGreaterThanOrEqual(0);
      expect(cents(b.projectSum) + cents(b.shareParkingSurroundings)).toBe(cents(u.area));
      expect(cents(b.netArea) + b.outdoor.reduce((s, o) => s + cents(o.weighted), 0) + cents(b.shareParkingSurroundings)).toBe(cents(u.area));
    }
  });

  it('shema odbija negativan udio', () => {
    const u = buildingBUnits[0]!;
    expect(unitSchema.safeParse(u).success).toBe(true);
    expect(unitSchema.safeParse({ ...u, area: 60 }).success).toBe(false);
  });

  it('zaokružuje na parnu (1,285 -> 1,28; 4,255 -> 4,26)', () => {
    const base = { area: 100, rooms: [{ name: 'Soba', area: 10 }], netArea: 10 };
    expect(areaBreakdown({ ...base, outdoor: [{ code: 'S1.7', name: 'T', area: 5.14, coefficient: 0.25 }] }).weightedOutdoor).toBe(1.28);
    expect(areaBreakdown({ ...base, outdoor: [{ code: 'S1.7', name: 'T', area: 8.51, coefficient: 0.5 }] }).weightedOutdoor).toBe(4.26);
  });
});
