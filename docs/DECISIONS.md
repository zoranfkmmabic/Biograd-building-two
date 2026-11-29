# Decisions log

Every decision the owner makes is recorded here, newest first.

## 2026-11-29 — Release 0.3.0 (inquiry form live)

| # | Question | Decision |
|---|---|---|
| 38 | Where leads go | Stored in Cloudflare D1 `mp-premium-leads`, then emailed via **Resend** to the owner's **Gmail** (Resend account opened with Gmail; info@ needs domain verification at mojsite.com later). Buyer copy off (`SEND_BUYER_COPY=false`) until a sending domain is verified. |
| 39 | Spam protection | Cloudflare Turnstile widget "MP Premium upiti" (hostname `mp-premium.workers.dev`). Embedded/automated browsers fail it (error 600010) — expected; tested OK from the owner's phone. |
| 40 | Secrets | `TURNSTILE_SECRET`, `RESEND_API_KEY`, `NOTIFY_EMAIL`, `IP_SALT` stored as encrypted Worker secrets in the Cloudflare dashboard (never in Git). Build variable `PUBLIC_TURNSTILE_SITE_KEY`. Workers Builds deploy command `npm run deploy` (deploy + D1 migrations). |
| 41 | Repo visibility | Owner keeps the repo **public**; GitHub Support asked to purge the accidentally pushed PDF (PR #9 commits). |
| 43 | Dependabot | Never merge Dependabot PRs without review; maplibre-gl major upgrades ignored (6.19 broke the map worker under CSP, reverted in #14). |
| 42 | Reply promise | Success message: "Javit ćemo vam se u najkraćem roku, najčešće unutar 24 sata." |

## 2026-11-29 — Round 3a (areas and price from the architectural project)

| # | Question | Decision |
|---|---|---|
| 33 | Sales areas (B) | Owner: S1 89,22 · S2 83,33 · S3 70,31 · S4 68,27 · S5 70,31 · S6 68,27 m². Room-by-room areas taken from the architectural project (private PDF in `nacrti/`, never published). |
| 34 | Price | **3.900 €/m²** (was 4.000). |
| 35 | Early-payment discount | **100 €/m²** (was 200) for 50 % paid by 31. 1. 2027. |
| 37 | Area difference | Owner: sales area − (net indoor + outdoor × project coefficients) = **share of parking and surroundings** (S1 21,84 · S2 18,04 · S3–S6 4,94 m²). Shown as its own row, computed from data. |
| 36 | Floor plans | Only plans from the architectural project, per unit plus whole-building drawing(s); title blocks, stamps and all person names cropped out. |

## 2026-11-29 — Release 0.2.0 (Phase 2 live)

| # | Question | Decision |
|---|---|---|
| 31 | Phase 2 | Full design approved by owner and live. Map without satellite until a licensed provider is chosen (decision 24). |
| 32 | Copy audit (Opus) | Removed claims not backed by docs: pool/jacuzzi/barbecue, "endless" terraces, "Zgrada A useljena", "planned recreation areas", implied value rise. **Open for owner:** confirm any of these to restore them; S5/S6 view; meta description "privatni vrtovi" (free units have no garden). |

## 2026-11-29 — Round 2a (confirmed facts)

| # | Question | Decision |
|---|---|---|
| 29 | Discount deadline | **31 January 2027** confirmed by owner. Shown as "do 31. siječnja 2027." from data. |
| 30 | Plot location | Building A = **Put Grande 77** (owner). Pin from the owner's old-site map: A 43.93256, 15.46386; B ~24 m north: 43.93278, 15.46386. Replaces the approximate pin (decision 23). |

## 2026-11-29 — Release 0.1.0 (Phases 0–1 live)

| # | Question | Decision |
|---|---|---|
| 25 | GitHub | Repo is **public**. `main` is protected: the `ci` check must pass, also for admins; no force-push. |
| 26 | Cloudflare | Owner's Cloudflare account (free). Worker `mp-premium-biograd` connected via Workers Builds: build `npm run build`, deploy `npx wrangler deploy`, preview `npx wrangler preview` (needs `"previews": {}` in wrangler.jsonc). Every PR gets a preview link `https://<branch>-mp-premium-biograd.mp-premium.workers.dev`. |
| 27 | Live address | Account subdomain changed from the owner's name to **mp-premium** (owner approved). Live: **https://mp-premium-biograd.mp-premium.workers.dev** until www.mp-premium.com. |
| 28 | Dependabot | Ignore TypeScript ≥7 (unsupported by @astrojs/check) and @types/node above the Node 24 LTS line. |

## 2026-11-29 — Round 1g (realism + globe map)

| # | Question | Decision |
|---|---|---|
| 21 | 3D realism | Owner asked for more realism (incl. olives). Rule: **layout of the approved 16:41 model is final**; only materials, light, textures and plants' look may change. Backup of the approved file kept. |
| 22 | Location map | Add a **globe-to-plot map** in "Lokacija": starts as Earth globe, flies down to the plot; Karta/Satelit toggle; markers for Soline, centre, Dalmaland, Marina Kornati. Built in the mockup with MapLibre + OpenFreeMap. |
| 23 | Exact plot location | **Open.** Krešimira Ćosića is not yet in OpenStreetMap; pin is approximate (centre of Put Grande, 43.93569, 15.45867). Owner to send a Google Maps pin. |
| 24 | Satellite imagery licence | Esri imagery in the mockup is **not allowed for a commercial site**. Before launch choose a licensed provider (e.g. MapTiler or Mapbox account). Decide in Phase 4. |

## 2026-11-29 — Round 1f (true source of the prototype)

| # | Question | Decision |
|---|---|---|
| 20 | Which prototype is the base | The **latest prototype is the local folder `C:\Users\Karlo\Downloads\biograd-zgrada-b`** (last change 28 Nov 2026, 16:41), NOT GitHub `Biograd-zgrada-2` (stops at 15:22). It has the owner-approved 3D (north parking, walls, west olive grove) and **floor plans `img/tlocrt-s1…s6.webp`**. Phase 0 imports from this folder. Its 3D replaces the rejected Sonnet rework (decision 19 layout is already in it). |

## 2026-11-29 — Round 1e (3D site layout)

| # | Question | Decision |
|---|---|---|
| 19 | 3D grounds | Parking on the **north** side. Wall around the whole plot, open only at entrances. **Two rows of realistic ~15-year-old olive trees on the west**, right inside the outer wall. Gate positions assumed on the east side, to be confirmed by owner. |

## 2026-11-29 — Round 1d (design, address, company)

| # | Question | Decision |
|---|---|---|
| 15 | Company data | Confirmed by owner: MP PREMIUM REAL ESTATE d.o.o., OIB 05803266844, Zagrebačka 93, Voloder. **Do NOT show the director's or any person's name** on the site. |
| 16 | Final address | **www.mp-premium.com** (replaces the old site). Needs the administrator who manages mojsite.com; do it when they are free. |
| 17 | Launch address until then | Free Cloudflare address (`…workers.dev`). Switch to www.mp-premium.com later. |
| 18 | Design | Use the **new prototype design** (more attractive, sells better), but keep the **old MP Premium logo** and the **old font (Inter)**. Inter replaces Fraunces + Manrope from §7. Colours, layout and features follow the new design. |

## 2026-11-29 — Round 1c (buyer details, domain, launch)

| # | Question | Decision |
|---|---|---|
| 8 | Lift | No lift. **Do not mention lifts anywhere.** |
| 9 | Language of replies | Croatian and English only. DE pages say "we reply in English or Croatian". |
| 10 | Energy class | **A+** |
| 11 | Domain / old site | New site **replaces** the old www.mp-premium.com, which will be switched off. It should look like the old site, so visitors notice no break. Exact address pending (see open questions). Email info@mp-premium.com (mail.mp-premium.com at mojsite.com) must keep working. |
| 12 | Key/cleaning/rental service | Not offered. Do not mention. |
| 13 | Company data | See decision 15 (confirmed, no personal names). |
| 14 | Floor plans | Owner sends later. Launch without them; add in an update. |

## 2026-11-29 — Round 1b (languages and buyers)

| # | Question | Decision |
|---|---|---|
| 6 | Languages | **Trilingual: HR (default), EN, DE**, with flag icons. All three in launch v1.0. Replaces decision 1 (HR + EN only). |
| 7 | Target buyers | Upper-middle class from Zagreb; Croatian returnees from the EU (mostly Germany, Austria); pensioners from Germany and Austria. Content adapted (see FOUNDATIONS §1.1). |

## 2026-11-29 — Round 1 (setup)

| # | Question | Decision |
|---|---|---|
| 1 | Language | Talk to the owner in English. Website in Croatian, **plus an English version, switched with a flag icon (EN) in the header**. English moves into launch v1.0. German stays later. |
| 2 | Enforcing "merge only when CI is green" | Make the GitHub repo **public** (free) and turn on a branch protection rule. Owner switches visibility themselves. |
| 3 | Cloudflare account | Owner has none. Create one in Phase 1 (I give exact steps). |
| 4 | Domain | `zgradab.mp-premium.com`. Note: the DNS for mp-premium.com is at **mojsite.com** (ns1/ns2.mojsite.com). Connecting the subdomain needs access to that account (Phase 4). |
| 5 | Unit status | Building B: S1–S3 sold, **S4, S5, S6 free**, none reserved. **Building A: all 6 sold.** |
