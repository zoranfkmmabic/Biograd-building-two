# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

- Phase 2: full design (planned)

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
