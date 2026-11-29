import type { APIRoute } from 'astro';
import { buildingAUnits, buildingBUnits, site } from '../data';
import { formatEUR, formatM2, price } from '../lib/price';
import { SITE_URL } from '../config';
import { deadlineLabel } from '../lib/building';

// llms.txt se generira iz podataka pri buildu, pa cijene i statusi nikad ne odstupaju od units.json.
export const GET: APIRoute = () => {
  const free = buildingBUnits.filter((u) => u.status === 'slobodno');
  const sideLabel = { zapad: 'zapad', istok: 'istok' } as const;
  const lines = buildingBUnits.map((u) => {
    const net = u.netArea !== undefined ? `, neto unutra ${formatM2(u.netArea)}` : '';
    const base = `- ${u.unit}, ${u.floorLabel.toLowerCase()}, ${sideLabel[u.side]}, prodajna površina ${formatM2(u.area)}${net}`;
    return u.status === 'slobodno'
      ? `${base}: ${formatEUR(price(u.area, site))}, slobodno`
      : `${base}: ${u.status}`;
  });
  const aSold = buildingAUnits.every((u) => u.status === 'prodano');

  const body = `# ${site.company.name} · Zgrada B, Biograd na Moru

> Novogradnja sa 6 stanova u Biogradu na Moru (Hrvatska). Adresa zgrade B: ${site.buildingB.address}. Zgrada A (Put Grande) je dovršena${aSold ? ' i svi njezini stanovi su prodani' : ''}. Zgrada B gradi se odmah iza zgrade A, ulaz je s istočne strane. Cijena ${formatEUR(site.pricing.pricePerM2)}/m². Energetski razred ${site.buildingB.energyClass}. Svaki stan u zgradi B ima kupaonicu i dodatni WC, natkrivenu terasu ili balkon i 2 parkirna mjesta. Površine prostorija preuzete su iz arhitektonskog projekta.

## Stanovi u zgradi B
${lines.join('\n')}

Slobodnih stanova: ${free.length} od ${buildingBUnits.length}.

## Uvjeti kupnje
- Useljenje: studeni 2027.
- PDV je uključen u cijenu; kupac ne plaća porez na promet nekretnina (kupnja od tvrtke).
- Popust ${formatEUR(site.pricing.earlyDiscountPerM2)} po m² uz uplatu 50 % cijene do ${deadlineLabel(site.pricing.discountDeadline, site.pricing.discountDeadlineConfirmed)}; ostatak može i kreditom.
- Kupnja samo kreditom je moguća, ali bez popusta (banka isplaćuje nakon uporabne dozvole).
- Prodaja izravno od investitora, bez agencije (ušteda oko 2 %).
- Stan se može iznajmljivati turistima.
- Stanovi se prodaju nenamješteni.

## Oprema
Potpuno opremljena kupaonica (Hansgrohe, Kolpa San, Laufen), dodatni WC, video portafon s umjetnom inteligencijom, električne rolete, podno grijanje u hodniku, WC-ima i dnevnom boravku, klima-uređaj u svakoj prostoriji, porculanske pločice, stolarija sa skrivenim šarkama, kamene stepenice, protuprovalna vrata.

## Lokacija
Oko 10 minuta hoda do centra Biograda, plaže Soline i aquaparka Dalmaland.

## Tvrtka i kontakt
- ${site.company.name}, OIB ${site.company.oib}, ${site.company.address}
- E-pošta: ${site.contact.email}
- Telefon: ${site.contact.phone}
- Stranica: ${SITE_URL}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
