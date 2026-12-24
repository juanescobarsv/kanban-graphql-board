# Project rules
- TypeScript strict, npm (ADR-002), tests with every change, conventional commits, one PR per task (squash).
- Public repository and public demo. Never commit secrets, personal e-mail addresses or private data; use `.env` (gitignored) and `.env.example`.
- Commands: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, `npm run test:e2e`. All must pass before a PR; CI runs the same steps.
- Tests never call a live API: unit tests use Apollo `MockedProvider`; e2e intercepts `**/graphql` or runs on the demo build. Every new test must be able to fail.
- Behaviour that needs layout (drag and drop) is tested in a real browser, not with hand-built events alone.
- Lockfile URLs stay on registry.npmjs.org.
- Keep the original look (ADR-001); no major-version upgrades without a separate reviewed PR.
- Log releases in `docs/build-log.md`; record decisions as short ADRs in `docs/decisions.md`.
