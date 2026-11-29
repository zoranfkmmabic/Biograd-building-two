# MP Premium – Zgrada B, Biograd na Moru

Ovo je internetska stranica za prodaju stanova u **Zgradi B** projekta MP Premium u Biogradu na Moru (Ulica Krešimira Ćosića 1, 23210 Biograd na Moru). Stranica je na hrvatskom, engleskom i njemačkom jeziku.

Stanove prodaje izravno tvrtka **MP PREMIUM REAL ESTATE d.o.o.**, bez agencije.

## Trenutno stanje

- **Faza 3** – obrazac za upit stvarno radi: upit se sprema u bazu i stiže vlasniku e-poštom (vidi „Kako rade upiti” niže). Postavljanje: [SETUP_PHASE3.md](SETUP_PHASE3.md).
- **Faza 2** – potpuni dizajn početne stranice (hero, projekt, zgrada B s 3D prikazom i tablicom, zgrada A, galerija, kvaliteta, Biograd, karta, pitanja, kontakt, chat). Engleska i njemačka verzija ostaju rezervirana mjesta do Faze 4.
- **Faza 1** – prva stranica spremna za objavu na Cloudflare Workers (pregledni link). Početna stranica je na hrvatskom; engleska i njemačka verzija su zasad rezervirana mjesta.
- **Adresa stranice uživo:** https://mp-premium-biograd.mp-premium.workers.dev (privremena, kasnije www.mp-premium.com).

## Poveznice

- Repozitorij (mjesto gdje se čuva sadržaj stranice): https://github.com/zoranfkmmabic/Biograd-building-two
- Adresa stranice uživo: https://mp-premium-biograd.mp-premium.workers.dev
- Korisnički vodič za vlasnika: [docs/USER_GUIDE.md](docs/USER_GUIDE.md)
- Temelji projekta: [docs/FOUNDATIONS.md](docs/FOUNDATIONS.md)
- Zapis odluka vlasnika: [docs/DECISIONS.md](docs/DECISIONS.md)
- Plan izrade: [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md)
- Povijest promjena: [CHANGELOG.md](CHANGELOG.md)

## Kako promijeniti status stana ili cijenu

Podatke o stanovima i cijenama mijenjate na jednom mjestu, na GitHubu, u pregledniku. Ništa ne morate instalirati.

### Promjena statusa stana

1. Otvorite https://github.com/zoranfkmmabic/Biograd-building-two
2. Kliknite mapu **src**, pa mapu **data**.
3. Kliknite datoteku **units.json**.
4. Kliknite ikonu **olovke** (Edit this file) u gornjem desnom dijelu.
5. Pronađite stan, npr. `"id": "B-S4"` (B = zgrada B, S4 = stan S4). U istom bloku pronađite `"status"` i promijenite riječ u navodnicima. Dopuštene su samo tri riječi: `"slobodno"`, `"rezervirano"` i `"prodano"`. Pazite da ne obrišete navodnike ni zareze.
6. Kliknite **Commit changes…** (zeleni gumb gore desno).
7. Odaberite **Create a new branch for this commit and start a pull request** i kliknite **Propose changes**.
8. Kliknite **Create pull request**.
9. Pričekajte nekoliko minuta. Pored naziva **CI** mora biti **zelena kvačica**. Ako je kvačica crvena (križić), nemojte spajati promjenu. Pogledajte poglavlje „Što ako nešto ne radi” u korisničkom vodiču.
10. Kliknite **Merge pull request**, pa **Confirm merge**. Stranica se objavljuje uživo za oko 2 minute.

### Promjena cijene po m²

Cijena svakog stana računa se sama: površina stana puta cijena po m². Zato mijenjate samo jedan broj.

1. Kao i kod statusa, otvorite mapu **src**, pa mapu **data**.
2. Kliknite datoteku **site.json**, pa ikonu **olovke**.
3. Pronađite `"pricePerM2"` i promijenite broj, npr. `4000`. Pišite samo broj, bez točke i zareza.
4. Ostali koraci isti su kao kod statusa, od koraka 6.

Cijene stanova ručno ne upisujte nigdje drugdje. Iznos popusta za rano plaćanje nalazi se u istoj datoteci, u retku `"earlyDiscountPerM2"`.

## Kako rade upiti (jednostavno)

1. Kupac ispuni obrazac „Pošaljite upit” na stranici i označi privolu. Cloudflare Turnstile (nevidljiva zaštita od robota) provjerava da je kupac čovjek.
2. Upit se **prvo spremi u bazu** (Cloudflare D1, tablica `leads`). Time se upit ne može izgubiti.
3. Zatim se šalje **e-pošta vlasniku** (preko usluge Resend) s imenom, kontaktom, stanom, cijenom i porukom. Kad vlasnik klikne „Odgovori”, odgovor ide izravno kupcu.
4. Ako e-pošta ne uspije, kupac svejedno vidi „Hvala!”, a upit ostaje u bazi. Greška se zapiše u zapisnik (Cloudflare > Workers > Logs).
5. Kupcu se potvrda e-poštom šalje tek kad se uključi `SEND_BUYER_COPY` (potrebna potvrđena domena u Resendu).
6. Zaštita: najviše 5 upita po uređaju u 10 minuta, skrivena „zamka” za robote, a IP adresa se ne sprema (samo nepovratni hash).

Upite pregledavate u Cloudflareu: **Storage & databases > D1 > mp-premium-leads > Tables > leads**. Sve tajne (ključevi) postavljaju se u Cloudflareu, nikad u kodu. Korak po korak: [SETUP_PHASE3.md](SETUP_PHASE3.md).

## Kako se stranica objavljuje

Svaka promjena prolazi iste korake:

1. Promjena se priprema na **zasebnoj grani** (branch, posebna kopija sadržaja). Stranica uživo ostaje netaknuta.
2. Otvara se **zahtjev za spajanje** (Pull Request), odnosno prijedlog promjene.
3. Automatski testovi (**CI**) provjeravaju promjenu. Ako test padne (crveni križić), ništa se ne objavljuje, a stranica uživo ostaje ista. Test štiti stranicu od pogrešaka, npr. tipkarske greške u statusu.
4. Vlasnik dobiva **pregledni link** i gleda promjenu. (od Faze 1)
5. Vlasnik kaže „da”.
6. Promjena se spaja u glavnu granu **main**.
7. Stranica je uživo za oko 2 minute. (od Faze 1, kad se poveže Cloudflare)

## Za developere

Naredbe se pokreću u terminalu, u mapi projekta. Stranica je statička (Astro), a objavljuje se na platformi Cloudflare Workers.

```
npm install        # instalira potrebne pakete (dovoljno jednom)
npm run dev        # pokreće lokalni pregled stranice na računalu
npm run build      # gradi objavljenu verziju stranice
npm run check      # provjerava ispravnost koda i podataka
npm test           # pokreće testove (uključujući testove cijena)
npm run test:site  # provjerava gotovu stranicu (poveznice, slike, obrazac, tajne)
npm run deploy     # objava + migracije baze (ovo je naredba za deploy u Workers Builds)
npm run cf:dev     # gradi i pokreće Worker lokalno (wrangler dev; treba .dev.vars prema .dev.vars.example)
```

### Struktura projekta

```
src/data/      podaci: units.json (stanovi), site.json (cijena, kontakti, tvrtka), faq.json (pitanja i odgovori)
src/pages/     stranice; src/pages/api/inquiry.ts je jedini dio koji radi na zahtjev
src/lib/inquiry/ logika upita (provjera, e-pošta, zaštita)
migrations/    SQL migracije baze upita (D1)
public/img/    fotografije i slike
public/js/     JavaScript datoteke (skripte za stranicu)
docs/          dokumentacija projekta
CHANGELOG.md   povijest promjena
```

Pravilo: svi podaci o stanovima, cijenama i kontaktima nalaze se samo u mapi `src/data`. Ne mijenjajte druge datoteke bez dogovora.
