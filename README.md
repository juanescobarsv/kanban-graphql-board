# Kanban GraphQL Board: a task board over a GraphQL API

[![CI](https://github.com/juanescobarsv/kanban-graphql-board/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/juanescobarsv/kanban-graphql-board/actions/workflows/ci.yml)

> Public repository. Live page: https://task-manager-app-lilac-delta.vercel.app (public). The Ravn coding challenge's original GraphQL API no longer exists, so the deployed page runs on a built-in demo API: sample tasks held in your browser, with search, filters, create, edit, delete and drag and drop all working until you reload. The GIF and screenshots below are captured from that same demo build.

![Demo: the board loads with its status columns, the search box narrows the cards to one task, a card is dragged from TODO to IN PROGRESS, then a new task is created in a modal and appears in the TODO column](docs/demo.gif)

> **Portfolio:** this is one of ten projects. Case studies, architecture diagrams and proof for all of them: https://juanescobar.vercel.app

## At a glance
Plain-text facts for people and for automated readers.
- **What it is:** a single-page task board (React, TypeScript, Apollo Client) that reads and writes tasks through a GraphQL API.
- **Problem it solves:** browsing, filtering and editing a team's tasks by status in one view, with the data layer kept behind typed GraphQL operations.
- **Key capabilities:** five status columns; name search and a filter panel (name, due date, owner, status, tags, points); create, edit and delete tasks; drag and drop between and within columns, saved through the API; loading and error states.
- **Tech stack:** TypeScript 5.9 (strict), React 19.3, Vite 6.4, Apollo Client 3.14, GraphQL 16 with graphql-codegen types, dnd-kit, Radix UI, react-datepicker, Sass, React Router 7, Vitest, Testing Library, Playwright, ESLint, Prettier, npm.
- **Results (measured 2026-12-25):** 89 unit and component tests; 91.5% line coverage on the files with logic (floor 80%); 33 Playwright e2e tests on production builds (4 against an intercepted API, 29 against the demo build, including real pointer, touch and keyboard drags and axe checks); reproduce with `npm run test:coverage` and `npm run test:e2e`.
- **Status and version:** v1.2.0, 2026-12-07. Not an AI project: no model calls, retrieval or evals.
- **CI:** GitHub Actions runs lint, format, typecheck, coverage, build and e2e on every pull request and on `main`.
- **Data:** by default (the deployed page) the app uses the in-browser demo API in `src/services/demoApi.ts` with synthetic sample tasks. With `VITE_LIVE_API=true` and `VITE_GRAPHQL_API_URI` set it shows whatever that GraphQL API returns. Tests never call a live API.
- **Where to look:** [Decisions](docs/decisions.md) · [Build log](docs/build-log.md)

## Contents
[Why](#why-this-exists) · [Features](#features) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Key decisions](#key-decisions-why-x-over-y) · [Tech stack](#tech-stack) · [Quality](#quality) · [Built with agents](#built-with-agents) · [Run locally](#run-locally) · [Trade-offs](#trade-offs-and-what-i-would-do-next) · [Author](#author)

## Why this exists
A kanban view is a good test of a GraphQL client: lists grouped by a field, optimistic local state, mutations that must refresh the list, and forms with many optional fields. This project follows an external design brief for the look and keeps the data layer typed end to end.

## Origin

I built this by hand as a coding challenge, against the challenge's own GraphQL API. Claude Code later polished it: tests, accessibility and type fixes, documentation and the demo capture (see [Built with agents](#built-with-agents)). The original commit history is kept, so the by-hand version is visible in the log. The challenge API is not part of this repository: point the app at your own GraphQL endpoint with `VITE_GRAPHQL_API_URI` (see `.env.example`).

The written trail of every merged pull request is in [docs/pr-history.md](docs/pr-history.md).

## Features
- Tasks grouped into BACKLOG, TODO, IN PROGRESS, DONE and CANCELLED columns with counts.
- Search by name from the top bar; filter panel with name, owner, status, tags, points and due date. The search box and the panel share the name filter, and a dot on the filter button shows that a filter is on.
- Create and edit tasks in a modal (name, estimate and due date are required; assignee and tags are optional); delete from the card menu with a confirmation.
- Drag cards between columns or reorder within one, with a mouse, or on the card's handle by touch or keyboard (Space, arrows, Space). The new status and position are saved with the update mutation; if the API rejects the move, the card goes back.
- Keyboard-operable icon buttons with accessible names; loading and error messages announced as live regions; closing a dialog returns focus to the control that opened it.
- Board and table views (the two icons above the board), sharing the same search and filters.
- Light and dark theme from the sun/moon button in the top bar; the choice is remembered in the browser.
- Sidebar links other than Dashboard are placeholders from the original design: they are disabled and show a "Placeholder" tooltip on hover and keyboard focus. They are hidden on phones.
- Error boundary and 404 page.
- Built-in demo API: unless `VITE_LIVE_API=true`, an Apollo link answers the six operations from sample data in memory, so the deployed page works without a server.

## Screenshots
![The board: BACKLOG, TODO, IN PROGRESS and DONE columns with task cards showing points, due date, tags and assignee, next to the sidebar](docs/screenshots/board.png)
![The create-task modal with a typed task name and Estimate, Assignee, Label and Due date options over the dimmed board](docs/screenshots/new-task.png)

Regenerate the GIF and screenshots after any UI change with `npm run demo:gif` (about 10 s; needs network access for the avatars and `npx playwright install chromium` once).

## Architecture
```mermaid
flowchart LR
  UI[React components] -->|useTasksQuery / useMutation| AC[Apollo Client 3 + InMemoryCache]
  AC -->|HTTP POST /graphql| API[(GraphQL API via VITE_GRAPHQL_API_URI)]
  GEN[graphql-codegen types and documents] -.types.-> UI
  DND[dnd-kit] --> UI
  AC -->|default: no server| DEMO[(In-browser demo API)]
```
The board query runs once per filter set; name search is applied on the client, other filters go to the API. Create, update, delete and drag refetch the list that is on screen, with its filters. A drop shows at once through an optimistic response. Decisions: [docs/decisions.md](docs/decisions.md).

## Key decisions: why X over Y
- Kept the original design instead of adopting a design system: it follows an external brief ([ADR-001](docs/decisions.md)).
- Kept npm instead of switching to pnpm: no product gain for the lockfile churn ([ADR-002](docs/decisions.md)).
- Apollo `MockedProvider` plus a network-level fake instead of MSW: no extra dependency and no test can reach a real API ([ADR-003](docs/decisions.md)).
- Test that hand-written GraphQL operations equal the generated documents instead of regenerating in CI, which needs the live schema ([ADR-004](docs/decisions.md)).
- A drop saves one task, at a position between its new neighbours, instead of renumbering the column ([ADR-006](docs/decisions.md)).
- Drag activates after 5px instead of immediately, so card menu clicks work ([ADR-005](docs/decisions.md)).

## Tech stack
- **App:** React 19.3, TypeScript 5.9 strict, Vite 6.4, React Router 7.18, Sass, Radix UI dialog and popover, react-datepicker, react-toastify, dnd-kit.
- **Data:** Apollo Client 3.14, GraphQL 16, graphql-codegen (typescript, typescript-operations, typescript-react-apollo).
- **Quality:** Vitest 5, Testing Library, Playwright, v8 coverage, ESLint (type-checked rules), Prettier.
- **Not used:** server rendering, a database, authentication logic (an optional bearer token is passed through), AI features.

## Quality
| Metric | Value (from real runs, 2026-12-25) |
|---|---|
| Tests / coverage | 89 tests; lines 91.5%, statements 91.5%, functions 88.8%, branches 84.9% on files with logic (`npm run test:coverage`) |
| End to end | 33 Playwright tests on production builds: 4 with the API intercepted, 29 against the demo build that visitors see (`npm run test:e2e`) |
| Lint / types | ESLint `--max-warnings 0`, `tsc -b` strict: both clean |
| Accessibility | axe-core finds no violation on the board, card menu, task form and its popovers, filters, profile, table and 404 page, in both themes at 1440 and 390 px (part of the e2e run) |
| Eval results, latency, cost | not applicable (no AI features, no server) |
| Lighthouse | not measured |

CI is defined in `.github/workflows/ci.yml` (lint, format, typecheck, coverage, build, e2e). The numbers above are from the CI run on `main` on 2026-12-25.

## Built with agents
Polished on 2026-12-02 in an unattended run: an orchestrator agent wrote the changes, a separate `code-reviewer` agent reviewed each PR and posted a verdict, and each PR merged only after local lint, typecheck, tests, build and e2e passed. Reviews caught a test that could not fail and a fix with no test; both were fixed before merge. Details in [docs/build-log.md](docs/build-log.md).

## Run locally
Requires Node 22, 22.22.2 or newer (the test tools need it). No API is needed: the board runs on built-in sample data. To use your own GraphQL API (any server that implements the schema in `src/graphql/generated/graphql.ts`), copy `.env.example` to `.env`, set `VITE_LIVE_API=true` and `VITE_GRAPHQL_API_URI`.
```bash
git clone https://github.com/juanescobarsv/kanban-graphql-board.git
cd kanban-graphql-board
npm ci
npm run dev              # http://localhost:5173
```
Or serve the production build with Docker (nginx on port 8080, on sample data; set `VITE_LIVE_API=true` and `VITE_GRAPHQL_API_URI` in your shell to use your own API):
```bash
docker compose up --build   # http://localhost:8080
```
Without an API, the tests still run: `npm test`, `npm run test:coverage`, `npx playwright install chromium && npm run test:e2e`. Other scripts: `npm run demo:gif`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run codegen` (needs the live schema).

## Trade-offs and what I would do next
- By touch, a card moves only by its handle; the rest of the card scrolls the board. The edit form has no status field, which would be a simpler way to move a card on a phone.
- The sidebar pages are placeholders (labelled as such in the UI). The original design also had attachment, subtask and comment counts on cards; they are left out because the API has no such fields.
- Avatars are images from robohash.org (fallback placehold.co), so the browser sends the shown names to that site. The board works without them.
- `DateTime` is typed as `Date` by codegen but arrives as an ISO string. Fixing it needs the live schema.
- A drop under a filter from the panel takes its place among the visible cards only, so it can end up level with a hidden card. Fixing it needs the full list, or an API that assigns positions.
- Apollo Client 3 to 4, and Vite and React tooling majors, are deliberately not upgraded in this pass.
- Layout is desktop first. On a phone the board scrolls sideways one column at a time and the table scrolls sideways.

## Author
**Juan Escobar**
- Portfolio: https://juanescobar.vercel.app
- GitHub: https://github.com/juanescobarSV
- LinkedIn: https://www.linkedin.com/in/juanescobarsv/
- Other projects (all public):
  - https://github.com/juanescobarsv/agent-orchestrator
  - [pr-review-copilot](https://github.com/juanescobarsv/pr-review-copilot): pull request review agent on the Claude Agent SDK and a custom Model Context Protocol (MCP) server.
  - [churn-radar](https://github.com/juanescobarsv/churn-radar): churn prediction with hybrid retrieval and an LLM evaluation suite on synthetic data.
  - https://github.com/juanescobarsv/field-copilot-mobile
  - https://github.com/juanescobarsv/mcp-gateway
  - [teamboard-saas](https://github.com/juanescobarsv/teamboard-saas): multi-tenant kanban SaaS with Postgres row-level security and realtime sync.
  - https://github.com/juanescobarsv/storefront-fake-checkout
  - https://github.com/juanescobarsv/validated-todo-list
  - https://github.com/juanescobarsv/rick-and-morty-registry
