# Build log

## Baseline (2026-12-02)

Fresh `npm ci` (public registry; the default private registry blocks locked versions with known CVEs). lint, typecheck, build and format all clean. No tests existed. CI only linted and built. Stack from the lockfile: React 19.1.0, TypeScript 5.8.3, Vite 6.4.6 (lockfile; 6.3.5 was installed at first), Apollo Client 3.13.8, GraphQL 16.11, react-router-dom 7.6.1, dnd-kit core 6.3.1, Sass 1.89.0.

README corrections found against the code:

- "Task Browsing / Creation" is true; editing, deleting, a filter panel and name search also exist and were not mentioned.
- Drag and drop moves cards in local state only; the API mutation is a TODO, so a reload resets it.
- Attachment, subtask and comment counts on cards are fixed placeholders (0, 5, 3), not API data.
- "User Management" is a profile popover only.
- "Responsive design" is overstated: there is one mixin with media queries and the layout is desktop first.
- The README's live demo link was "PENDING"; the GitHub repo homepage points at an existing public demo, which was left untouched (owner's decision).
- The Vercel debug `console.warn` and an unused `sass-migrator` dependency were present.

## Branch ledger

| Branch               | PR  | Result                                                                                                   |
| -------------------- | --- | -------------------------------------------------------------------------------------------------------- |
| polish/tests-ci      | #3  | merged: Vitest, Playwright, coverage floor, CI workflow, drag-click fix                                  |
| polish/types-hygiene | #4  | merged: accessibility, `isLoading` fix, dependency hygiene                                               |
| polish/docs          | #5  | merged: README, licence, security, dependabot, llms.txt, ADRs                                            |
| polish/demo-gif      | #7  | demo GIF (7 frames, 7.9 s, 247 kB), 2 screenshots, `npm run demo:gif` (gifenc 1.0.3, pngjs 7.0.0 pinned) |

| chore/docker-compose | #9 | Dockerfile (node build, nginx with SPA fallback), docker-compose.yml on :8080, v1.0.0 |
| perf/code-splitting | #10 | open: task form and filter panel (with react-datepicker) lazy-loaded, vendor manualChunks; entry chunk 224.6 to 19.0 kB gzip, first-paint JavaScript about 172 kB gzip (react 71, apollo 58, radix 24), performance 66 to 70, LCP 5.8 to 5.1 s, unused JavaScript 443 to 305 KiB; a first draft crashed from a circular import (caught by e2e), CommonJS helpers are pinned to the react chunk; new e2e opens the filter panel |

## Skipped

- Feature PR: name search already exists; nothing small and API-backed was left.

## PR: accessibility and SEO polish (2026-12-02)

- Lighthouse mobile on the production build (plain `npm run build`, local static server, 3 runs): accessibility 96 to 100, SEO 91 to 100; performance 66 and best practices 96 unchanged.
- The "Loading tasks" and error messages used dark text on the dark background (contrast 1.01:1). They now use existing color tokens: 5.25:1 for the loading text and 7.63:1 for the error text on `#222528`.
- The Suspense fallback of the lazy dashboard ("Loading tasks...", added by the code-splitting PR) uses the same loading-message class, so it is readable too.
- `index.html` gets a meta description.
- The remaining best-practices item is console errors caused by the missing challenge API, not source maps. A source-map fix would conflict with the code-splitting PR in `vite.config.ts`, so it is a follow-up after that PR merges.
- Measuring note: the Playwright build bakes in a fake API URL; run a plain build before Lighthouse or best practices reads 79 instead of 96.
- Gates, local only (GitHub Actions is billing-blocked): typecheck, lint, unit tests, build, e2e.

## v1.1.0: demo API for the deployed page (2026-12-07)
- The deployed page showed "Error loading tasks: Failed to fetch" because the challenge's GraphQL API is gone.
- With no `VITE_GRAPHQL_API_URI`, `src/services/apolloClient.ts` now uses an Apollo link backed by `src/services/demoApi.ts`: sample users and tasks in memory, filters, create, update and delete. A banner says the data is built in. With the variable set, the HTTP link is used as before.
- Tests: 4 unit tests for the demo API; a second Playwright project runs `e2e/demo.spec.ts` against a build with no API URL (board, search, create, no failed requests).

## v1.1.1: demo API is the default (2026-12-07)
- The Vercel project still carried `VITE_GRAPHQL_API_URI` for the dead API, which switched v1.1.0 back to the HTTP link. The HTTP link now needs `VITE_LIVE_API=true` as well, so the deployed page uses the demo API whatever the stale variable says.

## v1.2.0: views, theme and placeholder hints (2026-12-07)
- Sidebar links except Dashboard are disabled and show a "Placeholder" tooltip on hover and keyboard focus (`aria-disabled`, `role="tooltip"` linked by `aria-describedby`). Card counters carry a title saying the value is a placeholder.
- The board and table icons now switch between the column board and a sortable-by-status table (`TaskTable`), both using the same search and filters.
- The notification bell became a theme toggle. The neutral colors are CSS variables (`:root` dark, `:root[data-theme="light"]`), stored in localStorage as `kanban-theme`.
- Banner text names the Ravn challenge. `scripts/demo-gif.mjs` sets `VITE_LIVE_API=true` for its intercepted API. Tests: 65 unit, 6 e2e.

## Audit fixes (2026-12-24)
- Drag and drop was broken in the real app: `SortableContext` had no `id`, so a dropped card got the status "Sortable-6" and vanished. The unit tests passed because they built the drop events by hand. Moves now work, are saved with the update mutation and roll back if the API fails. A drag overlay keeps the card under the pointer over other columns.
- Enter on a card's menu button started a keyboard drag instead of opening the menu. Fixed.
- With a filter on, create, edit and delete did not update the visible list. They now refetch the active query, and changing a filter always reads the API.
- New `e2e/demo-changes.spec.ts`: real pointer and keyboard drags, changes under a filter, and the phone layout, on the demo build. The four drag and menu tests and the filter test failed before the fixes.
- The invented attachment, subtask and comment counts are gone from the cards. Phones show one column at a time and no placeholder links.
- Removed three unused dependencies; react-router 7.6 to 7.18 (production advisories: 2 high to 0). `vercel.json` sends unknown URLs to the app's 404 page.
- Tests: 68 unit, 12 e2e.

## Second audit pass, as a visitor (2026-12-24)
- The 404 page, the error page and the error boundary used Tailwind class names, but the project has no Tailwind. The "404" heading had a contrast of 1:1 with the page. They now share one small stylesheet.
- A search or filter scrolls the board to the first column with a match, and empty columns then say "No matching tasks." On a phone a match in a later column looked like no match.
- A task without an estimate showed "null Points". It now says "No estimate" (card) or "None" (table).
- On a phone the page slid 24px sideways because the sidebar kept its desktop margin.
- The disabled Create button looks disabled. Apollo no longer warns when a shorter task list replaces the cached one.
- Unknown URLs still answer HTTP 200, because `vercel.json` rewrites them to the app.
- Tests: 70 unit, 19 e2e. The seven new e2e tests are in `e2e/demo-visitor.spec.ts`; each failed before its fix.
- The keyboard drag e2e test was flaky (46 of 220 repeats failed on `main`): it pressed the arrow before dnd-kit had attached its key listener. It now waits for that; 150 of 150 repeats pass.

## Dependency update (2026-12-24)

- In-range updates and TypeScript 5.9. `npm audit`: 27 advisories to 0, all in development tooling. `overrides` lift lodash, `@graphql-tools/utils` and the minimatch of graphql-config under graphql-codegen 5; codegen output was identical before and after on the same schema.
- Radix dialog, popover and visually-hidden move together. With only the dialog updated, npm installed two copies of the Radix dismissable layer and the popovers inside the task form could not be clicked in the unit tests.
- Apollo Client 3.14 deprecates `connectToDevTools`; the client uses `devtools.enabled`.
- Left for a separate change: Apollo Client 4, graphql 17, graphql-codegen 8, Vite 8, ESLint 10, Sass 2, react-datepicker 9.

## Accessibility fixes (2026-12-24)
- A card was one big button with two more buttons inside. It is now a list item with a drag handle; the pointer can still drag the whole card, the keyboard uses the handle.
- Closing the task form or the filter panel dropped focus to the page body: Radix returns focus to its own trigger, and these dialogs open from state. `AppLayout` now remembers the opener. Deleting a card moves focus to its column heading.
- Due-date tags have dark text (white on green was 2.1:1). Tag text and accent-coloured text have their own shade per theme, and buttons with white text use a slightly darker red.
- The search field shows focus, every popover has a name, avatars are no longer Tab stops, and the board has a `<main>` landmark and an h1. The profile picture is a real button; Enter did nothing on it before.
- `/robots.txt` is a text file instead of the app. Avatars are requested at 96 px instead of full size, and a failed fallback image is no longer requested again and again.
- `e2e/demo-a11y.spec.ts` runs axe on eleven states in both themes at two widths, and walks the dialogs by keyboard. All nine tests failed before the fixes. One rule is ignored on react-datepicker day cells, whose names come from the library.
- Cards can be dragged by touch, on the handle (`touch-action: none`). Before, the browser took the gesture for scrolling. The new touch test failed before the change.
- Tests: 71 unit, 29 e2e. Not tested: screen readers, Safari and Firefox. The six placeholder sidebar links stay Tab stops, because their tooltip says that they do nothing.

## Code review fixes (2026-12-24)
- The search box and the filter panel changed the same name filter but each kept its own copy, so the box could say "flaky" over an unfiltered board, and the other way round. The filter now lives in one place. The filter button shows when a filter is on, and choices that were never applied are gone when the panel opens again.
- The task form sent `null` for the estimate and the due date, which `CreateTaskInput` forbids; the untyped mutation variables and a lenient demo API hid it. The variables are typed, the form asks for both, and the demo API refuses a task without them.
- An assignee can be removed ("Unassigned" in the list).
- Pressing on a card-menu item and sliding away dragged the card, because React sends events from the menu to the card.
- Finished and cancelled tasks no longer get the red overdue tag, and "due tomorrow" stays yellow after a 25-hour day.
- The demo API filter tests compare exact task names. Before, four of the five filters could be broken with every test green; each of those changes now fails a test.
- Not fixed: a drop under a panel filter can tie with a hidden card (see the README).
- Tests: 88 unit, 32 e2e. The new behaviour tests failed before the fixes.

## Bug fixes (2026-12-25)
- Escape or a click outside closed the task form during a save. When the save ended, it closed whichever task was open by then. The form now stays open until the save ends, as Cancel already did.
- "Try again" could not recover from a part of the app that failed to download, because `React.lazy` remembers the failure. For that error it now reloads the page; other errors still retry in place. On the demo a reload resets the visitor's changes.
- An error from a failed save was shown again on the next task that was opened.
- A failed delete closed the menu, so "Error deleting!" was only seen the next time the menu opened.
- Each fix has a test that failed before it. Tests: 89 unit, 33 e2e.
