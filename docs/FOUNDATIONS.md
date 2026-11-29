# FOUNDATIONS — MP Premium · Biograd na Moru · Building B website

> **Read this whole file before writing any code.**
> This is the single source of truth for the sales website of the second residential building (Building B) of the MP Premium project in Biograd na Moru, Croatia. It captures every decision made so far, the full content, the data, the design system, the hosting target (Cloudflare Workers) and the list of open questions and improvements.
>
> **Status: NOT FINISHED.** A working prototype exists (see §14). Your job is to rebuild it properly on Cloudflare Workers, then polish it **together with the owner** through short rounds of questions and feedback (§16). Do not guess on business facts: ask.

---

## 0. How to work with us (instructions for Claude Code)

1. **Language.** The website is **trilingual: Croatian (hr-HR, default), English and German** (see §1.1). Croatian copy rules: Talk to the owner in **Croatian** unless they write in English. All visible copy must be proofread, natural Croatian (correct diacritics č ć đ š ž, Croatian typographic quotes „…“, decimal comma, thousands dot: `255.280 €`, `63,82 m²`).
2. **Ask, don't invent.** Prices, areas, statuses, dates, legal terms, equipment brands, contact data: only from this file or from the owner. If something is missing, ask a specific question (§16).
3. **Work in small rounds.**
   - Build a step.
   - Deploy a preview, or run `wrangler dev` and send a screenshot.
   - Ask 3–5 concrete questions, each with a recommended answer, so the owner can reply "da" or "ne".
   - Apply the feedback, then move to the next step.
4. **The owner is not technical.** Explain in one or two plain sentences what they should click or decide. Never ask them to edit code.
5. **Never mention the reserve fund (pričuva)** anywhere on the site. Owner's explicit decision.
6. **Every change to prices or statuses must be made in one data file** (§6), never in several places.
7. Keep the site fast: target Lighthouse ≥ 95 on Performance, Accessibility, Best Practices and SEO, on mobile.

---

## 1. Project summary

| | |
|---|---|
| Developer / seller | **MP Premium Real Estate d.o.o.**, which sells directly with no agency |
| Existing website | www.mp-premium.com (old version, to be replaced or complemented) |
| Location | Biograd na Moru, Zadar County, Dalmatia, Croatia |
| Project | Two identical 3-storey buildings, 6 apartments each |
| **Building A** | **Finished.** Address: Put Grande. Stays visible on the site as proof of quality. |
| **Building B** | **Under construction.** It stands **directly behind (north of) Building A**. **Address: Ulica Krešimira Ćosića 1, 23210 Biograd na Moru.** **Entrance on the EAST side.** This is the product we sell. It must be visually emphasized everywhere. |
| Move-in (B) | **November 2027** (studeni 2027.) |
| Construction status (Nov 2026) | Ground floor poured and bricked, first-floor slab next. Real photos exist (§12). *Ask the owner monthly for new photos.* |
| Key difference B vs A | **Every apartment in Building B has an extra separate WC** (dodatni WC). Highlight it. |

**Main goal of the website:** make a buyer feel "wow" and send an inquiry or call for one of the 3 remaining apartments in Building B.

### 1.1 Target buyers (owner, 29 Nov 2026)

1. **Upper-middle-class buyers from Zagreb:** a second home or weekend place by the sea, or an investment.
2. **Croatian returnees (povratnici) living in the EU**, mostly in **Germany and Austria**.
3. **Pensioners from Germany and Austria.**

The site is **trilingual: Croatian (default), English and German**, with flag icons HR / EN / DE in the header. Every text, price, table, FAQ, form and chat answer is available in all three. The German must be natural and native-level, using standard German that works for both Germany and Austria.

What these buyers care about (shapes content and design):
- **Trust and solid build:** Germans and Austrians value "Massivbau" (real brick and concrete, no plasterboard), energy efficiency, a clean land registry, permits, warranty, and a real company with an imprint (Impressum).
- **Buying from abroad:** a clear step-by-step buying guide, remote viewing by video call, WhatsApp, and a contact person who answers in their language.
- **Easy travel:** driving times from Zagreb, Graz, Vienna and Munich, nearby airports, 2 parking spaces.
- **Year-round living (pensioners):** healthcare, shops, mild winters, quiet street, readable large text.
- **Energy class A+** (owner confirmed). Show it prominently, especially in German.
- **Inquiries are answered in Croatian and English only.** The German pages say so politely near the contact form ("Wir antworten gerne auf Englisch oder Kroatisch").
- **Do NOT mention:** the building has no lift (do not write about lifts at all), and no key-holding / cleaning / rental-management service is offered (do not mention).
- **Downloadable brochure (Exposé) and floor plans** in their language.

---

### 1.2 Company details (for footer / Impressum)

MP PREMIUM REAL ESTATE d.o.o. · OIB 05803266844 · Zagrebačka 93, Voloder · info@mp-premium.com · +385 91 947 5006.
**Never show any person's name** (director, owners) on the site. Owner decision.

## 2. Pricing & sales terms (business rules)

- **Price: 3.900 €/m²** for all apartments (Building B) — updated 29 Nov 2026 (was 4.000 €/m²). The price is the apartment's **sales area** (prodajna površina) × 3.900 €.
- **VAT (PDV) included.**
- The buyer **does not pay real-estate transfer tax** (porez na promet nekretnina), because they buy from a company.
- **No agency:** direct from the developer. The buyer saves about 2 % commission.
- **Early payment discount: 100 €/m²** (updated 29 Nov 2026, was 200 €/m²; so 3.800 €/m² effective) if the buyer pays **50 % of the price by January 2027** (do siječnja 2027.).
- **Bank loan:** allowed. The bank pays out only after the occupancy permit (uporabna dozvola), so **a 100 % loan purchase gets no discount**. **50 % paid now + the rest by loan does get the discount.**
- **2 parking spaces** included with every apartment.
- Apartments are sold **unfurnished**. Interior renders show a suggested design. "Key-in-hand" furnishing is available by agreement.
- **Tourist rental is allowed.** The neighbourhood is residential (many people live there ~8 months/year).
- EU citizens buy under the same conditions as Croatians. Non-EU buyers should contact the developer.
- **Do NOT mention the reserve fund (pričuva).**

### Computed prices (Building B, free units) — updated 29 Nov 2026 from the architectural project

| Unit | Floor | Side | Sales area | Price (3.900 €/m²) | With discount (3.800 €/m²) | Saving |
|---|---|---|---|---|---|---|
| S4 | 1st floor | East | 68,27 m² | **266.253 €** | 259.426 € | 6.827 € |
| S5 | 2nd floor | West | 70,31 m² | **274.209 €** | 267.178 € | 7.031 € |
| S6 | 2nd floor | East | 68,27 m² | **266.253 €** | 259.426 € | 6.827 € |

Prices must be **computed from the data**, never hard-coded in copy.

> **Open question for the owner:** should sold units still show their price, or only "Prodano"? (Current prototype: sold units show only "Prodano".)

---

## 3. Apartment data (single source of truth)

**Same status in BOTH buildings:** S1, S2, S3 are **sold**. S4, S5, S6 are **free**.
**Building A: all 6 units are sold** (owner confirmed 29 Nov 2026).

**Updated 29 Nov 2026 from the architectural project (MAPA 1, Building B "Biograd II", Sept 2025).** Room areas are the project's net areas (netto površine, sheets C.1.4–C.1.6 and "Iskaz ukupne ploštine podne površine zgrade", B.2.5–B.2.7). The sales area (prodajna površina) is the owner's figure and is what prices are computed from.

Layout: 2 apartments per floor. **West** = S1, S3, S5. **East** = S2, S4, S6. Ground-floor units have covered and uncovered terraces with access to the landscaped plot (the project gives no per-unit garden or parking area: 305,81 m² of landscaped ground on the whole plot, 12 parking spaces for 6 units).

| ID | Floor | Side | Sales area (m²) | Status | Indoor net rooms (m², project) | Net indoor | Outdoor (m², coefficient) |
|---|---|---|---|---|---|---|---|
| S1 | Prizemlje (ground) | West | 89,22 | **Sold** | Ulaz 5,46 · WC 2,75 · Soba 10,92 · Kupaonica 4,50 · Soba 11,42 · Dnevni prostor 25,42 | 60,47 | Natkrivena terasa 11,26 (×0,50) · Nenatkrivena terasa 5,14 (×0,25) |
| S2 | Prizemlje | East | 83,33 | **Sold** | Ulaz 5,46 · WC 2,75 · Soba 10,92 · Kupaonica 4,50 · Soba 11,42 · Dnevni prostor 24,02 | 59,07 | Natkrivena terasa 9,88 (×0,50) · Nenatkrivena terasa 5,14 (×0,25) |
| S3 | 1. kat | West | 70,31 | **Sold** | as S1 (living 25,42) | 60,47 | Natkriveni balkon 9,81 (×0,50) |
| S4 | 1. kat | East | 68,27 | **Free** | as S2 (living 24,02) | 59,07 | Natkriveni balkon 8,51 (×0,50) |
| S5 | 2. kat | West | 70,31 | **Free** | as S1 (living 25,42) | 60,47 | Natkriveni balkon 9,81 (×0,50) |
| S6 | 2. kat | East | 68,27 | **Free** | as S2 (living 24,02) | 59,07 | Natkriveni balkon 8,51 (×0,50) |

Project totals with its own coefficients (indoor + weighted outdoor): S1 67,38 · S2 65,29 · S3 65,37 · S4 63,33 · S5 65,37 · S6 63,33 (gross incl. full outdoor: 76,87 · 74,09 · 70,28 · 67,58 · 70,28 · 67,58). These do **not** equal the owner's sales areas; the site shows the project's room breakdown and the owner's sales area unchanged.

The difference is the unit's **share of parking and surroundings** ("udio u parkingu i okolišu"; owner confirmed 29 Nov 2026): S1 21,84 · S2 18,04 · S3–S6 4,94 m². Sales area = net indoor + outdoor × coefficient + that share. It is computed in `src/lib/areas.ts` (weighted rows rounded half-to-even, matching the project totals above) and shown as its own row in the unit breakdown.

Building A (all sold, prices not shown) keeps its old prototype data unchanged.

Unit descriptions (Croatian, approved):
- **S1:** Prostran stan u prizemlju s natkrivenom i otvorenom terasom te bujnim privatnim vrtom, idealnim za bazen ili dječju igru.
- **S2:** Stan u prizemlju s najvećim vrtom u zgradi i dnevnim boravkom savršenim za druženje.
- **S3:** Učinkovit i udoban stan na prvom katu s velikim dnevnim boravkom i natkrivenom terasom.
- **S4:** Praktičan stan na prvom katu, na istočnoj strani uz ulaz u zgradu, s dvije spavaće sobe i natkrivenom terasom.
- **S5:** Stan na vrhu zgrade s pogledom, velikim dnevnim boravkom od 27,6 m² i natkrivenom terasom.
- **S6:** Stan na vrhu zgrade s jednostavnim, svijetlim rasporedom i pogledom.

> **Ask the owner:** floor plans (PDF/PNG per unit), orientation/view per unit, exact garden shapes, ceiling height, whether S5/S6 have a view of the sea.

---

## 4. Equipment & build quality (approved content)

- **Real masonry:** all partitions in brick (no plasterboard), real cement plaster (no gypsum), stone staircase.
- **First-class porcelain tiles** 120 × 60 cm throughout the apartment.
- **Air conditioning in every room.** **Underfloor heating** in the hall, the WCs and the living room.
- **Triple-layer joinery**, anthracite colour, **hidden hinges**, **electric roller shutters**, built-in mosquito nets, sliding glass walls.
- **Insulation:** full concrete top slab, clay-tile roof with 10 cm insulation. Chimney for a fireplace and a hood vent to the roof for every kitchen.
- **Fully equipped bathroom** with premium brands **Hansgrohe, Kolpa San, Laufen**, plus a **separate extra WC** (Building B).
- **Security:** anti-burglary front doors, **video intercom with AI**, wall and fence around the whole plot.
- **EV-ready:** prepared for chargers, lit parking, **2 parking spaces** per apartment.
- **Direct from the developer:** no agency or commission (saves about 2 %), VAT included, no transfer tax.

---

## 5. Why Biograd (approved content)

- **Best small town to live in.** Biograd won **1st place in the "Kvaliteta života – mali gradovi" category (December 2025)**. *Ask the owner for the exact award name and source link so we can cite it.*
- **Royal town:** seat of Croatian kings in the 11th century. King Coloman was crowned here in 1102.
- **Gateway to the Kornati:** boats from the harbour and Marina Kornati to the Pašman channel islands, Kornati National Park and Telašćica Nature Park.
- **Nature:** pine forests, crystal-clear sea, and Vrana Lake Nature Park (the largest natural lake in Croatia) a few km away.
- **Year-round life:** schools, kindergartens, healthcare, shops, Biograd Boat Show, summer festivals. **Zadar airport about 30 min** by car.
- **Distances from the project:** town centre, **Soline beach** and **Dalmaland aquapark** each about **10 minutes on foot**. A shopping centre is nearby. A **golf course is planned**.

---

## 6. Information architecture (page sections, in order)

One long, scroll-driven landing page plus a few small extra routes.

1. **Sticky nav:**
   - Logo "MP Premium".
   - Links: Zgrada B (highlighted), Zgrada A, Galerija, Kvaliteta, Biograd, Lokacija, Pitanja.
   - Phone button, CTA "Pošalji upit".
   - Theme toggle (light/dark).
2. **Hero:**
   - Full-bleed best-angle photo of Building A (corner view).
   - Tag: "Zgrada B · preostala su još samo 3 stana".
   - **H1: "Živite ondje gdje drugi ljetuju."**
   - Sub-headline about new construction in Biograd, 10 min from the beach.
   - Fact row: 4.000 €/m² · 3 slobodna stana · od 255.280 € · useljenje 11/2027.
   - Two CTAs: "Pogledajte stanove u zgradi B", "Nazovite nas".
3. **Projekt:**
   - "Dvije zgrade, jedan projekt."
   - A simple site plan (SVG) showing A in front (south) and **B behind it (north), highlighted**, with the east entrance marked.
   - Two cards: B (hot, highlighted) and A (finished).
4. **Zgrada B (the core section, dark teal band):**
   - Headline: "Isti stanovi, nova zgrada. Odaberite svoj dom."
   - **Interactive 3D model** (§9) and a 2D SVG façade fallback.
   - **Apartment detail panel:**
     - status pill, name, floor, side, area
     - big computed price, "m² × 4.000 €/m²"
     - room chips with icons ("Dodatni WC" highlighted)
     - full room table
     - description
     - CTA "Pošalji upit za S4" (pre-selects the unit in the form)
   - **Table** of all 6 units: clicking a row selects the unit.
   - **"Zgrada B danas"**: a strip of real construction photos with dates.
   - Note on the discount, VAT, parking and that the apartments are unfurnished.
5. **Zgrada A:**
   - "Prva zgrada je gotova. Druga će biti još ljepša."
   - Real photo with the pin "Ovdje raste zgrada B".
   - Unit list with Prodano/Slobodno pills.
   - Invitation to view it live.
6. **Galerija:**
   - Horizontal scroll-snap carousel.
   - Real photos and renders, each with an honest caption (stvarna fotografija vs vizualizacija).
   - Lightbox on click.
7. **Kvaliteta:** 9 cards from §4.
8. **Zašto Biograd:** award badge, 4 cards (§5), photo grid with Wikimedia Commons credits.
9. **Lokacija:** distances, map link to Ulica Krešimira Ćosića 1, plus an embedded map (see improvements).
10. **Pitanja (FAQ):** accordion of 12 Q&As (§8). The same data feeds the chat widget.
11. **Kontakt:**
    - Email **info@mp-premium.com**, phone **+385 91 947 5006**.
    - Form: name, email/phone, apartment select, message, GDPR consent.
12. **Chat widget** (bottom-right): "Pitajte nas".
13. **Footer:**
    - © MP Premium Real Estate d.o.o., the Building B address.
    - "Prikazi su vizualizacije; stanovi se prodaju nenamješteni."
    - Image credits, privacy policy link.

Extra routes (nice to have): `/stan/s4`, `/stan/s5`, `/stan/s6` (shareable unit pages with their own OG image), `/en` (English version), `/de` (German version). Ask the owner before building translations.

---

## 7. Design system

**Feel:** Mediterranean, calm luxury, bright, sea and stone. "Premium but honest". Lots of white space, big photography, confident serif headlines.

- **Logo:** the existing MP Premium logo from www.mp-premium.com (`/images/mp-premium-logo.png`). Ask the owner for an SVG version.
- **Font:** **Inter** (variable), the same font as the old site, for headings, numbers and body text (owner decision 29 Nov 2026; replaces Fraunces + Manrope). Self-host it (woff2). Don't call Google Fonts at runtime.
- **Colours (CSS variables):**
  ```css
  --bg: light-dark(#ffffff, #0a1416);
  --soft: light-dark(#f2f6f5, #101e21);
  --ink: light-dark(#0f2126, #e8f1f0);
  --mute: light-dark(#53666a, #9fb3b4);
  --deep: #0b4a55;   /* Building B band, dark teal */
  --deep2: #07363e;
  --sea: #17b0a7;    /* accent, "Slobodno", CTA */
  --sold: #d2453b;   /* "Prodano" */
  --line: light-dark(#dbe5e4, #21363a);
  ```
- Light and dark mode (auto plus toggle).
- Large radius cards (20 px).
- Pill tags.
- Subtle scroll-reveal animations, respecting `prefers-reduced-motion`.
- **Building B is always visually stronger than A:** dark teal band, sea accent, "nova" badges. A uses a muted, ghost style.
- Status colours: **Slobodno = sea green**, **Prodano = red**, **Odabrano = white outline**.
- Mobile-first. Most buyers come from a phone, including Austria, Germany, Slovenia and Hungary.
- **Accessibility:**
  - WCAG AA contrast.
  - Full keyboard navigation of the 3D, table and FAQ.
  - Alt text on all images.
  - Visible focus.

---

## 8. FAQ (approved, also powers the chat)

Each entry has a question, **keywords** for matching in the chat, and an answer. Keep the keywords.

1. **Kolika je cijena i što je uključeno?**
   Cijena je 4.000 €/m² za sve stanove u zgradi B. Slobodni stanovi koštaju od 255.280 € (S4 i S6) do 262.200 € (S5). U cijenu su uključena 2 parkirna mjesta, klima-uređaj u svakoj prostoriji i potpuno opremljena kupaonica te dodatni WC.
2. **Koji su stanovi još slobodni?**
   U zgradi B slobodni su S4 (1. kat, istok, 63,82 m²), S5 (2. kat, zapad, 65,55 m²) i S6 (2. kat, istok, 63,82 m²). Prizemlje i zapadni stan na 1. katu su prodani.
3. **Kada je useljenje?**
   Zgrada B bit će useljiva u studenom 2027.
4. **Kako izgleda plaćanje?**
   Ako uplatite 50 % cijene odmah, a najkasnije do siječnja 2027., dobivate popust od 200 € po m². Ostatak plaćate prema dogovoru, a može i stambenim kreditom. Stan kupujete izravno od investitora, bez agencije.
5. **Mogu li kupiti stan kreditom?**
   Da. Banka isplaćuje kredit tek nakon izdavanja uporabne dozvole, pa se kod kupnje isključivo kreditom popust ne odobrava. Popust od 200 € po m² ipak možete dobiti ako 50 % cijene uplatite odmah, a ostatak financirate kreditom.
6. **Je li PDV uključen i koji su porezi?**
   PDV je uključen u cijenu. Budući da stan kupujete od tvrtke, ne plaćate porez na promet nekretnina. Prodaja ide izravno od investitora, bez agencije, pa uštedite i oko 2 % provizije.
7. **Mogu li stranci kupiti stan?**
   Državljani EU-a kupuju nekretnine u Hrvatskoj pod istim uvjetima kao hrvatski državljani. Za kupce izvan EU-a vrijede posebna pravila, pa nam se javite i rado ćemo pomoći.
8. **Koliko je do mora i plaže?**
   Do plaže Soline, centra Biograda i aquaparka Dalmaland ima oko 10 minuta hoda. Biograd je osvojio 1. mjesto u kategoriji „Kvaliteta života – mali gradovi” (prosinac 2025.).
9. **Što je od opreme uključeno?**
   Kupaonica je potpuno opremljena vrhunskim markama (Hansgrohe, Kolpa San, Laufen). Tu su i:
   - dodatni WC
   - video portafon s umjetnom inteligencijom
   - električne rolete
   - podno grijanje u hodniku, WC-ima i dnevnom boravku
   - klima-uređaj u svakoj prostoriji
   - porculanske pločice
   - stolarija sa skrivenim šarkama
   - kamene stepenice
   - protuprovalna vrata

   Stanovi se prodaju nenamješteni, a uređenje po sustavu „ključ u ruke“ nudimo po dogovoru.
10. **Mogu li stan iznajmljivati turistima?**
    Da, stan možete iznajmljivati turistima. U ovom dijelu Biograda ipak više ljudi živi u stanovima i po osam mjeseci godišnje, pa je okruženje mirno i stambeno.
11. **Prodajete li preko agencije?**
    Ne. Stanove prodajemo izravno, bez agencije, pa kupac uštedi oko 2 % provizije.
12. **Mogu li pogledati stan uživo?**
    Naravno. Zgrada A je dovršena i isto je izvedena, pa uživo vidite točno ono što kupujete. Nazovite +385 91 947 5006 ili pišite na info@mp-premium.com i dogovorit ćemo termin.

(The FAQ about the reserve fund was **deliberately removed**.)

---

## 9. Interactive 3D model (signature feature)

The prototype uses **Three.js r128** (vendored, no CDN), with a custom file `js/zgrada3d.js`. Rebuild or upgrade it (a current Three.js ES module is fine) while keeping all of the behaviour below.

**Scene:**
- **Building B** at the origin. **Building A** 24 m to the south (in front). Both have the same geometry.
- Footprint about 16 × 11 m, 3 floors of 3 m, with corner loggias SW and SE.
- **Realism must match the real photos** (`img/zgrada-a*.webp`):
  - **Walls:** white/cream stucco.
  - **Dark anthracite accents:**
    - **North façade:** a wide central dark panel with 2 small windows per floor, a dark canopy over the ground-floor entrance carrying **6 AC outdoor units**.
    - **West façade:** a central dark vertical stripe with small windows.
  - **Roof:** **red terracotta clay-tile hipped roof**, deep white eaves, dark gutters and downpipes, **3 chimneys**.
  - **Windows and loggias:**
    - anthracite frames with grey **roller shutters**
    - **frameless glass balcony railings** on the corner loggias
    - small east balconies
    - ceiling lamps in the loggias
  - **Grounds (owner correction, 29 Nov 2026):**
    - **parking on the NORTH side** (north of Building B): grey paving, white parking lines
    - **wall all around the plot** (low limestone wall + metal fence), **open only at the entrances**
    - **two rows of olive trees on the WEST side**, directly inside the outer wall. Realistic look, **about 15 years old** (gnarled trunk, silvery-green airy canopy)
    - **lavender** along the façade, green lawns, palms, cypresses
    - access road on the east
- **Building B entrance on the EAST**, with an HTML label "Ulaz · K. Ćosića 1".
- **Labels:** "Zgrada A · završena" (ghost style), "Zgrada B · nova" (accent style).

**Modes:**
- **"Izvana"** (exterior): slow auto-rotate, orbit, zoom, limited polar angle.
- **"Po etažama"** (exploded):
  - B's floors lift apart and the roof lifts off.
  - A fades to about 15 % opacity.
  - Each apartment becomes a coloured volume: green = free, red = sold, white outline = selected.
  - Clicking a volume or its label selects the unit, syncing the panel, table and form.

**Must also have:**
- A 2D SVG façade fallback when WebGL is unavailable, plus a reduced-motion setting.
- Lazy-load the 3D only when the section is near the viewport. Pause rendering when it is offscreen.

**Improvement ideas (ask the owner which to do first):**
- Load a real **glTF model** if the architect has CAD/Revit/SketchUp files. *Ask the owner.*
- **Sun-path slider** (time of day and season shadows) showing the terrace sun.
- A **"view from the terrace"** camera per unit, using a 360° photo from the roof or a drone. *Ask for drone photos.*
- Interior walk-through of one typical unit (from renders or a 3D floor plan).
- Floor-plan overlay per unit in exploded mode.

---

## 10. Chat widget ("Pitajte nas")

- Floating button bottom-right that opens a small chat panel with the MP Premium avatar.
- **v1 (prototype):**
  - Matches keywords against the FAQ, normalizing diacritics.
  - Shows suggested question chips.
  - Falls back to "call or email us" with the phone and email.
- **v2 (Workers):**
  - Add a Worker endpoint `/api/chat` that answers using **only** the FAQ and §2–§5 facts (an LLM with a strict system prompt and no invention).
  - Log unanswered questions to KV/D1 so the owner can add FAQs.
  - Rate limit it.
  - *Ask the owner whether they want an AI answer or only FAQ matching, and whether chats should be forwarded to email or WhatsApp.*
- Always offer **WhatsApp** and a **phone call** as one-tap buttons. *Ask the owner for their WhatsApp number (is it the same as the phone?).*

---

## 11. Lead capture (contact form)

- **Fields:**
  - name
  - email or phone
  - apartment (S4/S5/S6/"Nisam siguran")
  - preferred contact time
  - message
  - "Želim razgledati zgradu A" checkbox
  - **GDPR consent** (required)
- **v1 prototype:** opens a pre-filled `mailto:`.
- **Workers version:**
  - `POST /api/inquiry` validates the input.
  - **Cloudflare Turnstile** for spam protection.
  - Stores the lead in **D1** (or KV).
  - Sends an email to info@mp-premium.com (Cloudflare Email Routing / MailChannels / Resend). *Ask the owner which email to use and whether to also send a copy to the buyer.*
  - Shows a success state with "We'll call you within 24 h" (*confirm the SLA with the owner*).
- A simple protected `/admin` list of leads (Cloudflare Access) is a nice to have.

---

## 12. Media assets

All images are in `img/` as **webp** (max ~1500 px). Generate responsive sizes (`srcset`) and AVIF if possible.

| File | What it is | Type |
|---|---|---|
| `zgrada-a.webp` | Building A, best corner angle (hero) | Real photo |
| `zgrada-a-2.webp` | Building A with B's construction site behind it on the right (pin "Ovdje raste zgrada B") | Real photo |
| `zgrada-a-3.webp` | Building A, entrance and paved parking | Real photo |
| `zgrada-a-zapad.webp` | Building A, west façade (shutters, dark stripe, parking lines, lavender) | Real photo |
| `gradiliste-jug.webp` | Building B under construction, from the south | Real photo, Nov 2026 |
| `gradiliste-istok.webp` | Building B under construction, east side (future entrance) | Real photo, Nov 2026 |
| `gradiliste-sjever.webp` | View from the north: B's foundations on the left, A in the background (shows the north façade with the 6 AC units) | Real photo, Nov 2026 |
| `hero.webp`, `aerial.webp`, `garden.webp`, `side.webp` | Exterior renders | Visualization |
| `living.webp`, `lounge.webp`, `kitchen.webp`, `bath.webp` | Interior renders | Visualization |
| `biograd.webp`, `soline.webp`, `dalmaland.webp`, `golf.webp` | Location images | From the old site |
| `town.webp`, `riva.webp`, `sunset.webp`, `coast.webp` | Biograd photos | **Wikimedia Commons** (credit required: japus CC BY 2.5, lienyuan lee CC BY 3.0, Andrej Neuherz CC BY-SA 3.0, unknown author CC BY-SA 3.0) |

Rules:
- Always label **real photo** vs **visualization** honestly.
- Photos from the old site were enhanced (contrast, saturation, sharpening) because they looked flat. Keep them lively but natural.

**Ask the owner for:**
- drone/aerial photos of the real plot
- sunset photos from the upper floors
- a short video (hero background or reel)
- floor plans per unit
- the logo in SVG
- a photo of the team or developer (trust)
- a monthly construction photo

---

## 13. SEO, AI-readability & analytics

- `<html lang="hr">`.
- **Title:** "Stanovi na prodaju Biograd na Moru · Novogradnja zgrada B | MP Premium".
- **Meta description:** "Novogradnja u Biogradu na Moru: stanovi na prodaju u zgradi B, Ulica Krešimira Ćosića 1, 4.000 €/m², privatni vrtovi, dodatni WC, 2 parkirna mjesta, 10 minuta od plaže Soline."
- **Primary keywords:** *stanovi na prodaju Biograd na Moru*, *novogradnja Biograd*, *stan Biograd na Moru*, *nekretnine Biograd*, *stan blizu mora Dalmacija*, *stan od investitora bez agencije*.
  - Secondary: *Wohnung kaufen Biograd*, *apartment for sale Biograd na Moru*. These need translated pages.
- **Static JSON-LD** in `<head>` (generated from the data file at build time):
  - `ApartmentComplex` with `Offer` per unit (price, `availability` InStock/SoldOut, `priceCurrency` EUR)
  - `FAQPage`
  - `Organization` / `RealEstateAgent`
  - `PostalAddress`
- OG/Twitter cards with a dedicated 1200×630 image. Canonical URL.
- `robots.txt`, `sitemap.xml`, and **`llms.txt`** (a plain-text summary of the project, prices, terms and contacts for AI agents) must all stay.
- The content must be readable **without JavaScript**: prices and the unit table are rendered server-side or at build time, not only by JS.
- Analytics: **Cloudflare Web Analytics** (cookieless, so no consent banner is needed). Track events: unit selected, 3D mode switch, phone click, WhatsApp click, form submit.
- *Ask the owner:* final domain (e.g. `biograd.mp-premium.com` or `mp-premium.com/zgrada-b`), Google Business Profile, Search Console access.

---

## 14. Current prototype (reference)

- **Repository:** `github.com/zoranfkmmabic/Biograd-zgrada-2`, branch `main`.
- Single static `index.html` (inline CSS and JS), `js/three.min.js`, `js/OrbitControls.js`, `js/RoomEnvironment.js`, `js/zgrada3d.js`, `img/*.webp`, `robots.txt`, `sitemap.xml`, `llms.txt`.
- Course docs in the repo: `README.md`, `CONCEPT.md`, `ARCHITECTURE.md`, `FEATURES.md`, `UI_UX.md`.
- **Data lives in JS arrays:** `U` (Building B units), `A` (Building A units), `FAQ`, `G` (gallery).
- `window.ZB = {U, pick, cur, onPick}` bridges the page and the 3D module.
- Hash `#etaze` opens the 3D in exploded mode (useful for testing).
- Use it as the visual and content reference. Copy text, data and behaviour, then improve the structure.

---

## 15. Target architecture — Cloudflare Workers

**Recommended stack** (confirm with the owner, but this is the default):

- **Astro** (static output plus a few server endpoints) deployed to **Cloudflare Workers with Static Assets** (`wrangler.jsonc` with an `assets` binding). An alternative is plain HTML plus a minimal Worker. Choose Astro for components, i18n and image handling.
- **Data:** `src/data/units.json`, `faq.json`, `gallery.json`, `site.json` (prices, dates, contacts). Everything renders from these.
- **3D:** a Three.js island (`client:visible`), with the SVG fallback rendered statically.
- **Worker endpoints:**
  - `POST /api/inquiry`: Turnstile check, D1 insert, email notification.
  - `POST /api/chat` (optional, v2): FAQ/LLM answer, logging of unknown questions.
  - `GET /api/units`: JSON of units (lets the owner change statuses later without a redeploy, if moved to KV/D1).
- **Bindings:**
  - `DB` (D1) for leads
  - `KV` (optional) for unit status overrides
  - `TURNSTILE_SECRET`
  - `NOTIFY_EMAIL`
  - secrets via `wrangler secret put`
- **Images:** pre-generate responsive webp/avif at build, or use Cloudflare Images. Long cache headers.
- **Security headers:** CSP (allow self, Turnstile, analytics), HSTS, Referrer-Policy, Permissions-Policy.
- **Environments:** `preview` (workers.dev URL for owner review) and `production` (custom domain).
- **Deploy:** `npx wrangler deploy`, optionally GitHub → Workers Builds for automatic deploys on push to `main`.
- **Easy status updates for the owner:** either edit `units.json` via a simple GitHub web edit, or (better) a tiny password-protected `/admin` page behind Cloudflare Access, with a toggle per unit (Slobodno / Rezervirano / Prodano). *Ask the owner which one they prefer.*
- Add a **"Rezervirano"** (reserved) status: amber colour, in the data model from day one.

Deliverables in the repo:
- `README.md` with how to run, deploy and change prices and statuses (in Croatian, simple)
- `wrangler.jsonc`
- `.dev.vars.example`

---

## 16. Polishing process — questions Claude Code must ask

Work through these in rounds. **Ask max 5 questions at a time**, each with a recommended default, and a screenshot or preview link.

**Round 1: basics and hosting**
1. Which domain should the site live on? (Recommended: `zgradab.mp-premium.com`, or replace the old site.)
2. Who owns the Cloudflare account? Can you add Claude Code's deploy token, or will you run `wrangler login` yourself?
3. Should leads go to info@mp-premium.com only, or also to a mobile phone (WhatsApp/SMS)?
4. Is the WhatsApp number the same as +385 91 947 5006?
5. Is the logo available as SVG/PNG?

**Round 2: sales content**
6. Are S4, S5, S6 still free today? Is anything reserved?
7. Show prices for sold units, or just "Prodano"?
8. Can we add a "Rezervirano" status?
9. Exact source/link of the "Kvaliteta života – mali gradovi 2025" award?
10. Is there a sea view from S5/S6? From which direction?
11. Do you have floor plans per unit (PDF/PNG)?
12. Payment schedule after the 50 % (e.g. % at roof, % at occupancy permit)? Can we show it as a timeline?
13. Is "key-in-hand" furnishing offered with a price range or package names?

**Round 3: wow factor**
14. Can you provide drone photos or a video of the plot and the sea?
15. Do you want a "view from your terrace" per unit (360° photo)?
16. Do you want a price calculator (with or without the discount, loan estimate)?
17. Do you want an English and German version? (Recommended: yes, for foreign buyers.)
18. Do you want an AI chat (answers from our facts only) or FAQ-only?
19. Do you want an "uživo razgled" (viewing) booking calendar instead of only a form?

**Round 4: trust and legal**
20. Company details for the footer: OIB, registered address. Privacy policy text.
21. Building permit number / developer references (other finished projects)?
22. Testimonials from Building A buyers?
23. Any warranty terms to mention?

After each round:
- Summarize the decisions in a `DECISIONS.md` log.
- Update this foundations file if a fact changes.

---

## 17. Improvement backlog (prioritized)

**P0: must have for launch**
- Rebuild on Cloudflare Workers with data-driven content (§15). Server-rendered prices and unit table.
- Working inquiry form (Turnstile, D1, email). WhatsApp and call buttons that stay visible on mobile.
- 3D model with exploded floors and unit selection, plus a fallback. Lazy-loaded.
- Construction progress section with dated photos ("Zgrada B danas").
- Full SEO / JSON-LD / llms.txt, OG image, Lighthouse ≥ 95.
- Honest labels: real photo vs visualization. No pričuva.

**P1: high impact on buyers**
- **Unit pages** `/stan/s4` etc. with floor plan, rooms, price, discount price, share button and their own OG image.
- **Price calculator:**
  - area × 4.000
  - discount −200 €/m² if 50 % by Jan 2027
  - show the saving in € (e.g. S5 saves 13.110 €)
  - optional loan estimate
- **Urgency and social proof:**
  - "3 od 6 stanova prodano"
  - countdown to the discount deadline (31. 1. 2027 — *confirm the exact date*)
  - "Zgrada A rasprodana / useljena" (*confirm*)
- **Compare units** side-by-side (S4 vs S5 vs S6).
- **Construction timeline** (foundations → floors → roof → façade → occupancy permit, Nov 2027) with a progress bar.
- **Gallery lightbox** with swipe, plus a before/after slider (construction site vs render).
- Interactive **map** (privacy-friendly: static map image plus a link, or MapLibre) with walking routes to Soline, the centre and Dalmaland.
- **EN + DE** versions with hreflang.

**P2: delight**
- Sun-path / shadow slider in 3D. Terrace view per unit.
- Drone video hero (muted, with a poster image, respecting data-saver).
- AI chat via a Worker with strict grounding, and logging of unanswered questions.
- Viewing booking (Cal.com embed or a simple slot picker).
- Downloadable **PDF brochure** per unit (generated by the Worker).
- Newsletter / "obavijesti me o napretku gradnje" (monthly construction update email).
- Admin page to switch unit status and upload new construction photos.

---

## 18. Definition of done (for each round)

- Works on mobile (iPhone/Android) and desktop, light and dark.
- No console errors. 3D falls back gracefully.
- All prices match §2 (automated test: price = m² × 4000, discount = m² × 3800).
- Croatian copy proofread. No mention of pričuva.
- Deployed to the preview URL. The owner has seen a screenshot and given feedback, and the feedback is logged in `DECISIONS.md`.

---

*Prepared from the approved prototype and the owner's decisions, 29 November 2026. Contact: info@mp-premium.com · +385 91 947 5006.*
