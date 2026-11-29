# Korisnički vodič za vlasnika

Ovaj vodič objašnjava kako upravljati stranicom za prodaju Zgrade B (MP Premium, Biograd na Moru). Ne morate znati programirati. Dovoljno je da slijedite korake i da odgovorite na pitanja.

Oznake u naslovima pokazuju od koje faze izrade pojedina stavka radi:
- **(od Faze 1)** – radi kad se stranica poveže s Cloudflareom.
- **(od Faze 3)** – radi kad se upiti kupaca počnu slati na e-mail.

Ako nešto nije jasno, pitajte Claude-a u chatu. Pitanje možete postaviti i na engleskom.

---

## 1. Kako pregledati promjenu prije objave (od Faze 1)

1. Claude vam pošalje **pregledni link** (preview). Link vodi na privremenu verziju stranice.
2. Otvorite link na telefonu i na računalu.
3. Provjerite tekst, cijene i slike.
4. Ništa se još nije objavilo. Stranica uživo ostaje ista dok ne kažete „da”.

---

## 2. Kako odobriti promjenu (od Faze 1)

1. Ako je sve u redu, u chatu napišite **„da”**.
2. Promjena se spaja u glavnu granu, i stranica se za oko 2 minute mijenja uživo.
3. Ako nešto nije dobro, napišite što treba promijeniti, npr. „Promijeni boju za S5” ili „Ovaj tekst nije točan”. Claude ispravlja i šalje novi pregledni link.

Nikada ne odobravajte promjenu ako niste sigurni u cijenu ili status stana.

---

## 3. Promjena statusa stana

Status pokazuje ima li stan još slobodnih mjesta. Dopuštena su tri statusa:

| Status u podacima | Što posjetitelj vidi na stranici | Boja |
|---|---|---|
| `slobodno` | Slobodno | zelena (morska) |
| `rezervirano` | Rezervirano | žuta/narančasta |
| `prodano` | Prodano | crvena |

Koraci (u pregledniku, na GitHubu):

1. Otvorite https://github.com/zoranfkmmabic/Biograd-building-two
2. Kliknite mapu **src**, pa mapu **data**.
3. Kliknite datoteku **units.json**. U njoj je popis stanova. Svaki stan ima svoj `"id"`, npr. `"B-S4"` za stan S4 u zgradi B (zgrada A ima `"A-S1"` … `"A-S6"`).
4. Kliknite ikonu **olovke** (Edit this file) u gornjem desnom dijelu.
5. Pronađite stan, npr. `"id": "B-S4"` (B = zgrada B, S4 = stan S4). U istom bloku pronađite `"status"` i promijenite riječ u navodnicima, npr. iz `"slobodno"` u `"prodano"`.
   - Pazite da ostanu navodnici i zarezi.
   - Smiju se upisati samo: `slobodno`, `rezervirano`, `prodano`.
6. Kliknite **Commit changes…** (zeleni gumb gore desno).
7. Odaberite **Create a new branch for this commit and start a pull request**, pa kliknite **Propose changes**.
8. Kliknite **Create pull request**.
9. Pričekajte nekoliko minuta. Pored naziva **CI** mora biti **zelena kvačica**.
10. Kliknite **Merge pull request**, pa **Confirm merge**. Stranica se objavljuje za oko 2 minute.

Ako je pored naziva CI crveni križić, nemojte spajati promjenu. Pogledajte točku 7.

Napomena: Ako prodate stan ili rezervirate, dovoljno je promijeniti samo status. Cijena i prikaz na stranici mijenjaju se sami.

---

## 4. Promjena cijene po m²

Cijena jednog stana računa se automatski: **površina stana × cijena po m²**. Zato jednim brojem mijenjate cijene svih stanova.

1. Otvorite mapu **src**, pa mapu **data**, pa datoteku **site.json**.
2. Kliknite ikonu **olovke**.
3. Pronađite `"pricePerM2"` (sada je `4000`) i upišite novi broj, npr. `4100`. Bez točke i zareza.
4. Ostali koraci isti su kao u točki 3, od koraka 6.

Cijene ručno ne upisujte nigdje drugdje. Ako ne znate koji broj treba upisati, pitajte Claude-a.

---

## 5. Nove fotografije gradnje

Stranica pokazuje fotografije gradnje s datumom. Jednom mjesečno pošaljite novu fotografiju. (od Faze 2)

1. Uslikajte gradilište ili izaberite fotografiju.
2. Pošaljite je Claude-u u chatu.
3. Napišite **datum** (mjesec i godinu), npr. „Studeni 2026., pogled s istoka”.
4. Napišite je li to **stvarna fotografija** ili **vizualizacija** (računalni prikaz izgleda zgrade). Stvarne fotografije i vizualizacije na stranici moraju biti jasno označene.
5. Claude dodaje fotografiju na stranicu i šalje vam pregledni link.

---

## 6. Upiti kupaca (od Faze 3)

Kupci vam mogu poslati upit preko obrasca na stranici, WhatsAppom ili pozivom.

- Svi upiti stižu na e-mail **info@mp-premium.com**.
- Upiti se primaju na hrvatskom i engleskom jeziku. Na stranici to piše i na njemačkoj verziji.
- Telefon za pozive: **+385 91 947 5006**.
- Odgovorite na upit što prije. Kupci kupuju iz inozemstva i često pitaju više puta.

---

## 7. Što ako nešto ne radi

**Crveni križić pored CI** znači da test nije prošao. U tom slučaju **ništa nije objavljeno**. Stranica uživo ostaje onakva kakva je bila.

Što napraviti:
1. Ne spajajte (ne kliknite Merge) promjenu.
2. U chatu opišite što ste mijenjali i što piše na stranici.
3. Claude će pronaći grešku i popraviti je.

Greška je najčešće tipkarska: npr. riječ „slobodnoo” umjesto „slobodno”. Test to uhvati prije objave, pa stranica ostaje ispravna.

Ne pokušavajte sami popravljati kod. Dovoljno je javiti Claude-u.

---

## 8. Kontakti i važne odluke

**Tvrtka:** MP PREMIUM REAL ESTATE d.o.o.
**OIB:** 05803266844
**Adresa:** Zagrebačka 93, Voloder
**E-mail:** info@mp-premium.com
**Telefon:** +385 91 947 5006

Na stranici se ne prikazuju imena osoba. To je odluka vlasnika.

Sve važne odluke bilježe se u datoteci [docs/DECISIONS.md](DECISIONS.md). Ako želite provjeriti što je dogovoreno i kada, otvorite tu datoteku.

Ostale dokumente možete pogledati ovdje:
- [docs/FOUNDATIONS.md](FOUNDATIONS.md) – temelji projekta, cijene i sadržaj
- [docs/BUILD_PLAN.md](BUILD_PLAN.md) – plan izrade po fazama
- [README.md](../README.md) – tehnički pregled projekta
- [CHANGELOG.md](../CHANGELOG.md) – povijest promjena
