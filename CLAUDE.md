# Project rules (copied from the portfolio factory)
Follow the factory rules: TypeScript strict, npm (ADR-002), validation at boundaries, tests with every change, conventional commits, one PR per task (squash).
PRIVACY: this repo is PRIVATE and must stay private. Never run `gh repo edit --visibility public`, never publish anything externally. The existing public demo URL is the owner's decision; do not change it. Never commit secrets; use `.env` (gitignored) and `.env.example`. Build secret-shaped test strings at runtime; a committed literal makes GitGuardian flag the PR.
Definition of done: typecheck, lint, tests, build, e2e on touched flows, reviewers approved, docs updated, build-log entry.
Log every phase in docs/build-log.md; record decisions as short ADRs in docs/decisions.md.

## Operating protocol (always on)
@docs/operating-protocol.md
Token efficiency: keep reports short (at most 15 lines), delegate heavy reading to subagents, test the affected scope per task and the full suite once per wave, do not re-plan on resume (rebuild state from the branch ledger and docs/decision-log.tsv).

## Lessons from teamboard-saas (retro)
- GitHub squash merges ignore `merge=union`, so append-only shared logs conflict on nearly every PR (mcp-gateway, agent-orchestrator). Use one docs file per task and reserve ADR numbers per task.
- Each agent uses its own unique scratch directory for local Postgres and temp files, and never deletes a path it did not create.
- When one GitHub account authors and reviews PRs, formal approval is impossible: reviewers post `gh pr review --comment` with a PASS or FAIL verdict, and the orchestrator merges on green CI plus that verdict.
- Every agent prompt carries a turn budget and a report deadline (for example: report by turn 30 of 40); push WIP before it.
- Never rewrite history on a shared branch. Scan commits for secret-shaped literals before the first push.
- Implementers push WIP and send a report before their turn limit.
- Reviewers must show every new test can fail (no `every()` on possibly-empty lists, no absence-only checks without a matching presence check).
- Tenant-filter regression tests run as the owner role so RLS cannot mask a missing `organization_id` filter.
- Never bypass a red check; fix or stabilise the gate and record an ADR.


## Project facts
- Commands: `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, `npm run test:e2e`. All must pass locally before a PR (GitHub Actions may be unavailable).
- Tests never call the live API: unit tests use Apollo `MockedProvider`, e2e intercepts `**/graphql`.
- This machine's npm may point at a private registry: install with `--registry https://registry.npmjs.org --userconfig /dev/null` and keep lockfile URLs on registry.npmjs.org.
- Keep the original look (ADR-001); no major-version upgrades without a separate reviewed PR.
