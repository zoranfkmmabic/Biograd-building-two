# Build plan — MP Premium · Zgrada B website

Status: **DRAFT v2 (Round 1 answers applied, see DECISIONS.md), waiting for owner approval.** No code is written until approved.
Source of truth: [FOUNDATIONS.md](FOUNDATIONS.md). Date: 29 Nov 2026.

## How we work

- **Orchestrator (main session, Opus):** plans, splits work, reviews, keeps docs in sync. Does not write code.
- **Haiku:** simple tasks: copying content/images from the prototype, docs, README, user guide, changelog.
- **Sonnet:** real building: pages, styling, form backend, 3D model, tests, CI.
- **Opus:** hard audits before each release: security, prices/legal copy, performance, accessibility.
- **Every change** goes on a branch → Pull Request → CI must be green → Cloudflare makes a preview link → owner looks → merge to `main` → live.
- **Context:** owner tells me at ~80 %. I then write `handoff.md`. We never pass 85 %. Auto-compact is off globally.

## Phases (small, each ends with something the owner can see)

| # | Phase | What the owner gets | Who builds | Audit |
|---|---|---|---|---|
| 0 | **Setup** | Repo skeleton, CI tests on GitHub, docs folder (README, USER_GUIDE, CHANGELOG, DECISIONS), images and texts imported from the prototype repo | Haiku + Sonnet | — |
| 1 | **Data + first live page** | All prices/statuses from one data file. A plain but correct page live on a Cloudflare preview link. *Owner sets up Cloudflare here (I give exact clicks).* | Sonnet | price tests in CI |
| 2 | **Full design + all sections** | Hero, Projekt, Zgrada B (table + detail panel + 2D façade), Zgrada A, Galerija, Kvaliteta, Biograd, Lokacija, FAQ, footer. Light/dark. Mobile first. | Sonnet | Opus: Croatian copy + honesty labels |
| 3 | **Inquiries that work** | Contact form → saved safely + email to info@mp-premium.com, spam protection (Turnstile), sticky WhatsApp + call buttons, FAQ chat (no AI yet) | Sonnet | **Opus: security audit** |
| 4 | **English + German (flags HR / EN / DE)** | Whole site in 3 languages; `/en`, `/de` pages; buyer guide "Kupnja korak po korak", travel times, Impressum + privacy policy in all 3 | Sonnet + Haiku | Opus: native-level DE/EN check |
| 4b | **SEO + speed → LAUNCH v1.0** | Google-ready in HR + EN + DE (JSON-LD, sitemap, hreflang, llms.txt, share images, German keywords like "Wohnung kaufen Kroatien am Meer"), Lighthouse ≥ 95 | Sonnet | **Opus: full release audit** |
| 5 | **3D model** (signature feature) | Rotating 3D building, "Po etažama" exploded view, click a unit to select it; 2D fallback stays | Sonnet | Opus: performance + accessibility |
| 6 | **Sales boosters (P1)** | Unit pages `/stan/s4…` with floor plans, price calculator, discount countdown, construction timeline, compare units, **downloadable brochure (Exposé) PDF in 3 languages**, "book a video viewing" button | Sonnet | Opus |
| 7 | **Monthly updates** | "Obavijesti me o gradnji" email list (monthly photos; keeps buyers abroad warm) | Sonnet | Opus |
| 8 | **Delight (P2)** | Admin page for statuses/photos, AI chat, viewing booking, PDF brochure, drone video | Sonnet | Opus |

Each release: update README, USER_GUIDE, CHANGELOG, DECISIONS, and FOUNDATIONS if a fact changed.

## CI tests (simple, run on every Pull Request)

1. Site builds without errors.
2. Data file is valid (every unit has area, status, floor, side).
3. **Prices are right:** price = m² × 4.000, discount = m² × 3.800, Croatian number format.
4. **The word "pričuva" never appears** in the built site.
5. No broken internal links. Every image has alt text.
6. Later (phase 4): Lighthouse score check.

## Security & speed defaults

- Secrets (Turnstile key, email settings) only in Cloudflare, never in GitHub.
- Strict security headers (CSP, HSTS…), spam protection, rate limit on the form.
- Leads stored in Cloudflare D1, visible only to the owner.
- No cookies → no cookie banner (Cloudflare Web Analytics, static map instead of Google Maps embed).
- Self-hosted fonts, responsive WebP/AVIF images, 3D loads only when scrolled near.
- Dependabot for library updates.

## Recommendations

1. **Launch v1.0 (phases 0–4) before Christmas, 3D after.** The 200 €/m² discount ends January 2027, about 8 weeks away. That deadline is the strongest sales hook, so the site is worth most *now*. 3D is the riskiest, slowest part; the 2D façade covers it until then.
2. **Cloudflare Workers Builds** connected to GitHub: push to `main` = live, every Pull Request = its own preview link for the owner.
3. **Status changes v1:** edit one file on GitHub in the browser (I'll write a 5-step guide). Admin page later (phase 8).
4. **Email:** use Cloudflare's own email sending to info@mp-premium.com (free, no extra service).
5. **Chat v1:** FAQ matching only. AI chat later, if people actually use the chat.
6. **Award claim:** only show it if we have a source link. Otherwise remove it (false claims are a legal risk).
7. **Add "Rezervirano"** status from day one (amber).

## Made for our buyers (Zagreb, returnees and pensioners from DE/AT)

- **Three languages** with flags, natural German (works for Germany and Austria).
- **"Massivbau" message up front** in DE: real brick, cement plaster, stone stairs, triple-layer windows. Germans and Austrians pay for this.
- **Buying from abroad, step by step:** OIB, notary, contract, payment, keys. Verified with the owner, no guessing.
- **Remote viewing:** "Video-Besichtigung per WhatsApp" button.
- **Travel times** card: Zagreb, Graz, Vienna, Munich by car, plus nearby airports.
- **Year-round life** card: healthcare, shops, pharmacy, mild winter, quiet street.
- **Comfort for pensioners:** large readable text, strong contrast, big buttons, phone number always visible.
- **Trust block:** Impressum with company details, permit, warranty, energy class, Building A sold out and lived in.
- **"When you are not there":** tourist rental allowed; key/cleaning/rental help (if the owner offers it).

## Replacing the old site (www.mp-premium.com)

- The old site (Next.js on a mojsite.com server) still shows **old prices** (2.900 €/m², 219.000 €) and old dates. The new site fixes this.
- Keep the look familiar: logo, black top bar, white pages, uppercase headings, language flags.
- **Redirect old addresses** (`/appartments/apartment-s4`, `/contact-us` …) to the new pages, so Google results and shared links keep working.
- Carry over: construction news, brochures (HR/EN), map of nearby places.
- **Email must not break:** info@mp-premium.com runs on mail.mp-premium.com at mojsite.com. When the domain moves to Cloudflare, the mail records are copied over exactly and tested before switching.

## After launch: updates

Yes, the site can be upgraded anytime. The owner sends what is new (floor plans, photos, a new price, an idea). Claude builds it on a branch → CI tests → the owner gets a preview link → the owner says "da" → merge → live in about 2 minutes. The live site never breaks during work.

## Issues found in the foundation file

- The file refers to the prototype repo `Biograd-zgrada-2` (public, has the images and prototype). Our new repo is `Biograd-building-two` (private, empty). Plan: copy images/content from the prototype into the new repo.
- Only one foundation file was in `docs/`. The prototype repo has 5 more docs (CONCEPT, ARCHITECTURE, FEATURES, UI_UX, README). Phase 0 reads them for anything missing.
- Discount date: "by January 2027" vs "31. 1. 2027" — needs one exact date.
- Hero uses a photo of Building A while we sell B. Fine (identical), but caption must say so.
- "Video intercom with AI" is vague; buyers may ask what it does.
- Building A unit availability is unclear ("as shown on the site").
- Private repo on a free GitHub plan **cannot force** "merge only when CI is green". Options in the questions.
