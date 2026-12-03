# Pull request history

This repository was rebuilt from a cleaned copy of its Git history. The original pull request pages live in a private archive, so this file keeps the written trail: one entry per merged pull request, in order, with the stated reason for the change.

Merged pull requests: 9. Dependabot updates are left out.

## #1 feat: modal of Add New Task + fix: query fix for the TaskQuery (2025-06-05)

## #2 Merging with main (2025-06-06)

## #3 test: add Vitest, Testing Library, Playwright e2e and CI workflow (2026-12-02)

The repo had no tests and its CI only linted and built. This adds a safety net before any further change.

## #4 fix: accessibility and type hygiene (2026-12-02)

Real accessibility and hygiene problems found while writing the tests in #3. Nothing cosmetic: the look and copy are unchanged.

## #5 docs: README to the factory template, metadata files and ADRs (2026-12-02)

The README described a different, earlier state (generic copy, "PENDING" demo link, unmentioned features) and the repo lacked the standard metadata files.

## #7 docs: demo GIF, screenshots and npm run demo:gif (2026-12-02)

Last step of the polish run: the UI is final (no feature PR was needed), so the README gets its demo GIF and screenshots.

## #9 chore(infra): add docker-compose (2026-12-02)

- Dockerfile (node build, nginx serve) and docker-compose.yml serving the production build on :8080. - README: `docker compose up --build` under Run locally; version line to v1.0.0. - .gitignore: `.claude/`; .dockerignore. No secrets: `VITE_GRAPHQL_API_URI` is public build-time config with a localhost default. `docker...

## #10 perf(build): lazy-load dialogs and split vendor chunks (2026-12-03)

Mobile Lighthouse baseline: performance 66, LCP 5.8 s, one 759 kB (226 kB gzip) main chunk with about 443 KiB unused JS. The task form, filter panel and date picker were bundled into the first load although they only appear after a click.

## #11 fix(a11y): readable status messages and meta description (2026-12-03)

Baseline Lighthouse: accessibility 96 (color-contrast failed), SEO 91 (no meta description), best practices 96.
