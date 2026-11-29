import type { Site } from '../data/schema';

type Pricing = Pick<Site['pricing'], 'pricePerM2' | 'earlyDiscountPerM2'>;
type HasPricing = { pricing: Pricing };

const NBSP = '\u00A0';

// Cijene su cijeli eurima; zaokruživanje na cent sprječava pogreške s decimalama (npr. 63,82 × 4000).
const round2 = (n: number) => Math.round(n * 100) / 100;

export const price = (area: number, site: HasPricing): number => round2(area * site.pricing.pricePerM2);

export const discountedPrice = (area: number, site: HasPricing): number =>
  round2(area * (site.pricing.pricePerM2 - site.pricing.earlyDiscountPerM2));

export const saving = (area: number, site: HasPricing): number => round2(price(area, site) - discountedPrice(area, site));

// Vlastito formatiranje (ne Intl): hr-HR u ICU-u ne grupira četveroznamenkaste brojeve (4000),
// a mi uvijek želimo "4.000". Rezultat je tako isti u svakom Node/ICU okruženju.
const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** 255280 -> "255.280 €" (točka za tisućice, nerazlomljivi razmak prije €). */
export const formatEUR = (n: number): string => `${groupThousands(String(Math.round(n)))}${NBSP}€`;

/** 63.82 -> "63,82 m²" (zarez za decimale, nerazlomljivi razmak prije m²). */
export const formatM2 = (n: number): string => {
  const [int = '0', dec = '00'] = n.toFixed(2).split('.');
  return `${groupThousands(int)},${dec}${NBSP}m²`;
};
