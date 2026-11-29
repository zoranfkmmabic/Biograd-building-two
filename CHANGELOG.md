# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

- Phase 4: English and German (planned)

## [0.3.0] — 2026-11-29 (inquiry form live, tested end to end)

### Phase 3: inquiries that work

#### Added

- `POST /api/inquiry`: the only on-demand route (`export const prerender = false`); all pages stay prerendered. Validates with zod (name 2–100, email or phone, unit S4/S5/S6/"Nisam siguran", message ≤ 2000, preferred time ≤ 100, consent must be true, honeypot, body ≤ 10 KB), checks the `Origin` header (SITE_URL and the preview host pattern), verifies Cloudflare Turnstile server-side (with `remoteip`), limits 5 inquiries per 10 minutes per IP hash, answers JSON `{ok:true}` / `{ok:false,error,field?}` with `Cache-Control: no-store` and security headers.
- D1 database `mp-premium-leads` (binding `DB`, EU jurisdiction, auto-provisioned on deploy) with `migrations/0001_leads.sql` (leads) and `0002_rate_limit.sql`. The lead is stored first; the IP is only stored as SHA-256(IP + daily salt).
- Email through the Resend HTTP API (no SDK): Croatian plain-text + escaped HTML notification to `NOTIFY_EMAIL` with the unit price computed from data and Reply-To set to the buyer; optional buyer confirmation behind `SEND_BUYER_COPY`. A failed email never loses the lead and never turns a stored inquiry into an error for the buyer (error is logged, `email_status` is `failed`).
- Contact form now posts via `fetch`: Turnstile (explicit render, loaded only near the viewport or on focus; test key `1x00000000000000000000AA` unless `PUBLIC_TURNSTILE_SITE_KEY` is set), honeypot, loading state, inline accessible errors, success message. Fallback e-mail and phone stay visible.
- `SETUP_PHASE3.md`: click-by-click owner setup (Turnstile, Resend, secrets, build variable, deploy command).
- Tests: schema, origin check, IP hash, rate limit, e-mail escaping and handler (fake D1, mocked fetch); site tests for form, Turnstile container, CSP and "no secrets in dist".

#### Changed

- `@astrojs/cloudflare` adapter added (`imageService: 'compile'`, `session: false`). Build output is now `dist/client` (static assets, `_headers`) and `dist/server`; site tests read `dist/client`.
- `wrangler.jsonc`: `main`, D1 binding, `vars` (SITE_URL, SEND_BUYER_COPY); `previews` has no D1 binding, so previews never touch the production database.
- npm scripts: `deploy` (= `wrangler deploy` then `wrangler d1 migrations apply DB --remote`), `deploy:preview` (= `wrangler preview`), `db:migrate:local`.
- CSP in `public/_headers`: only `https://challenges.cloudflare.com` added to `script-src`, `frame-src` (new) and `connect-src`.
- Privacy page describes what the form stores. `.dev.vars.example` lists all variables.

## [0.2.1] — 2026-11-29

### Areas, floor plans and price from the architectural project (29 Nov 2026)

#### Changed

- Unit breakdown now shows "Udio u parkingu i okolišu" (sales area − project sum; S1 21,84 / S2 18,04 / S3–S6 4,94 m², owner confirmed 29 Nov 2026) and weighted outdoor values (area × coefficient), so the list sums to the sales area; computed in `src/lib/areas.ts`, schema requires share ≥ 0.
- Price is now 3.900 €/m² (was 4.000); early-payment discount is 100 €/m² (was 200), so 3.800 €/m² with discount. Free units: S4/S6 266.253 € (259.426 € with discount), S5 274.209 € (267.178 €, saving 7.031 €).
- Building B units S1–S6: rooms, net indoor area, outdoor parts (terraces/balconies with the project coefficients) and sales areas (89,22 / 83,33 / 70,31 / 68,27 / 70,31 / 68,27 m²) in `units.json`. `area` is the sales area and drives all prices. The project's own weighted totals differ from the sales areas; the site shows the project's room breakdown plus the owner's sales area.
- Unit cards and detail panel list every room (with project room code), "Ukupno neto (unutra)", outdoor parts with coefficients and "Prodajna površina"; the units table shows net indoor and sales area.
- Old prototype garden sizes (132,6 / 180,1 m²) removed from Building B (the project has no per-unit garden). FAQ, meta description, llms.txt and tests updated.
- `schema.ts`: rooms get an optional project code, new `outdoor` parts and `netArea` (must equal the sum of rooms); ground-floor garden no longer mandatory.

#### Added

- Clean floor plans `tlocrt-b-s1..s6.webp` cropped from the project (title blocks, stamps and names removed, metadata stripped) replacing the old prototype plans.
- "Nacrti zgrade B" gallery with lightbox: ground-floor plan, façades JZ/JI and site plan (`drawings.json`, `zgrada-b-*.webp`).


## [0.2.0] — 2026-11-29
### Phase 2: full design

#### Added

- Full Croatian home page built from Astro components (`src/components`): sticky nav (responsive, hamburger below 1360 px, theme toggle remembered in localStorage), hero, trust strip, Projekt (SVG site plan: A south, B north, east entrance, north parking, west olive grove), Zgrada B (lazy 3D island, server-rendered 2D facade fallback, detail panels, units table, free-unit cards with floor plans, dated construction photos), Zgrada A, gallery (scroll-snap carousel and accessible lightbox), quality (9 cards), Zašto Biograd (with Wikimedia credits), Lokacija (globe-to-plot map, travel card), FAQ accordion, contact form (mailto for now), FAQ chat widget, mobile bottom bar, footer.
- One selection shared by 3D, facade, table, cards and contact form (`window.ZB` bridge).
- New data files `quality.json`, `biograd.json`, `location.json`, `construction.json` (validated by zod); `site.json` gets `buildingA` coordinates.
- Map: MapLibre GL from npm (dynamic import near the viewport), OpenFreeMap liberty style, globe projection, replay button, cooperative gestures. No satellite layer (decision #24).
- Photos moved to `src/assets/img` and served through `astro:assets` (AVIF and WebP, responsive, lazy except the hero).
- Site tests: every section id, gallery caption types, no Esri/arcgisonline, no award wording, 12 FAQ entries, 3D fallback SVG, chat data block, exact discount date.

#### Changed

- Owner-confirmed facts: discount deadline shown as "do 31. siječnja 2027." (from data); plot location is Building B at 43.93278, 15.46386 (Building A at Put Grande 77), so the "approximate pin" note is no longer shown.
- `public/js/zgrada3d.js` replaced with the approved final 3D (realism and full roofs); `public/js/karta.js` removed (replaced by the bundled map script).
- CSP in `public/_headers`: `https://tiles.openfreemap.org` added to `img-src` and `connect-src`, `blob:` added to `img-src`, new `worker-src 'self' blob:` (MapLibre). Still no inline scripts or styles.
- Astro `vite.build.assetsInlineLimit: 0` so page scripts are always external files.

## [0.1.0] — 2026-11-29 (live: https://mp-premium-biograd.mp-premium.workers.dev)

### Phase 1: first live page

- Shared layout (`src/layouts/Base.astro`): head/SEO/Open Graph tags, skip-link, header with logo, section links, HR/EN/DE flags and phone button, footer with Impressum and Privatnost links, light/dark theme.
- Croatian home page rebuilt on the layout: hero with computed free-unit count and prices, trust strip, Building B table and cards for free units (price, early-payment price, rooms, floor plan, inquiry link), Building A (sold out) and contact sections. Readable without JavaScript.
- Placeholder pages `/en/` and `/de/` (noindex), friendly `404`, draft `/impressum/` and `/privatnost/` (noindex).
- `sitemap.xml` and `robots.txt` generated at build from `SITE_URL`.
- `wrangler.jsonc`: `workers_dev`, `preview_urls` and `observability` enabled for Cloudflare Workers Builds.
- Tests: free-unit count, card prices, no price on sold rows, page existence, noindex, no inline scripts/styles.

### Phase 0: project setup

### Added

- Documentation: `docs/FOUNDATIONS.md` (project facts and content), `docs/BUILD_PLAN.md` (phases and rules), `docs/DECISIONS.md` (owner decisions log), `README.md`, `docs/USER_GUIDE.md` (owner guide in Croatian), and this `CHANGELOG.md`.
- Astro skeleton (static output) with i18n configuration for Croatian (default), English and German.
- Data files as the single source of truth: `src/data/units.json` (apartments), `src/data/site.json` (price per m², discount, contacts, company data), `src/data/faq.json` (questions and answers), with schema validation.
- Price calculation (area × price per m²; early-payment discount) with automated tests.
- Continuous integration on GitHub Actions: build, data validation, price tests and site checks on every Pull Request.
- Dependabot configuration for dependency updates.
- Cloudflare Workers configuration (`wrangler` config) for the static site.
- Assets imported from the approved prototype: building photos, construction photos, floor plans S1–S6, 3D model, globe location map and the MP Premium logo.

### Security

- Security headers for the site (Content Security Policy, HSTS, Referrer-Policy, Permissions-Policy).
