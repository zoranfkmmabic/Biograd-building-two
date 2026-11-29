# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] — 0.1.0 Phase 0: project setup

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
