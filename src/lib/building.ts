// Izvedeni podaci za prikaz (sve se računa iz units.json i site.json, nikad ručno).
import { buildingAUnits, buildingBUnits, site } from '../data';
import { formatEUR, price } from './price';

export const freeUnits = buildingBUnits.filter((u) => u.status === 'slobodno');
export const freeCount = freeUnits.length;
export const lowestFreePrice = freeUnits.length ? Math.min(...freeUnits.map((u) => price(u.area, site))) : null;
export const buildingASoldOut = buildingAUnits.every((u) => u.status === 'prodano');

/** 3 -> "preostala su još samo 3 stana" */
export function remainingPhrase(n: number): string {
  if (n === 0) return 'svi stanovi su prodani';
  if (n === 1) return 'preostao je još samo 1 stan';
  if (n < 5) return `preostala su još samo ${n} stana`;
  return `preostalo je još ${n} stanova`;
}

/** 3 -> "3 slobodna stana" */
export function freePhrase(n: number): string {
  if (n === 1) return '1 slobodan stan';
  if (n >= 2 && n <= 4) return `${n} slobodna stana`;
  return `${n} slobodnih stanova`;
}

const MONTHS_GEN = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];

/** "2027-01-31" -> "31. siječnja 2027." */
export function deadlineLabel(iso: string, exact = true): string {
  const [y = '', m = '1', d = '1'] = iso.split('-');
  const month = `${MONTHS_GEN[Number(m) - 1]} ${y}.`;
  return exact ? `${Number(d)}. ${month}` : month;
}

/** "2027-11" -> "11/2027." */
export function moveInLabel(ym: string): string {
  const [y = '', m = ''] = ym.split('-');
  return `${m}/${y}.`;
}

export const telHref = `tel:${site.contact.phone.replaceAll(' ', '')}`;
export const priceLabel = (area: number) => formatEUR(price(area, site));

/** Rok popusta iz podataka: točan datum kad je potvrđen, inače samo mjesec i godina. */
export const discountDeadlineText = deadlineLabel(site.pricing.discountDeadline, site.pricing.discountDeadlineConfirmed);

const MONTHS_NOM = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];

/** "2027-11" -> "studeni 2027." */
export function moveInName(ym: string): string {
  const [y = '', m = '1'] = ym.split('-');
  return `${MONTHS_NOM[Number(m) - 1]} ${y}.`;
}
