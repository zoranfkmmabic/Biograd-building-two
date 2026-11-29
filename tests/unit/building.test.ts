import { describe, expect, it } from 'vitest';
import { buildingBUnits } from '../../src/data';
import { deadlineLabel, freeCount, freePhrase, lowestFreePrice, moveInLabel, remainingPhrase } from '../../src/lib/building';

describe('izvedeni podaci zgrade', () => {
  it('broj slobodnih odgovara podacima', () => {
    expect(freeCount).toBe(buildingBUnits.filter((u) => u.status === 'slobodno').length);
    expect(lowestFreePrice).not.toBeNull();
  });
  it('množine i datumi', () => {
    expect(remainingPhrase(3)).toBe('preostala su još samo 3 stana');
    expect(remainingPhrase(1)).toBe('preostao je još samo 1 stan');
    expect(freePhrase(3)).toBe('3 slobodna stana');
    expect(deadlineLabel('2027-01-31')).toBe('31. siječnja 2027.');
    expect(moveInLabel('2027-11')).toBe('11/2027.');
  });
});
