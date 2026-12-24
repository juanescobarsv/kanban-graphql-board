# Decisions

## ADR-001: Keep the original design
The UI follows an external design brief (Figma-derived tokens and layout). The polish pass changes no styling, copy or behaviour except bug fixes. Rejected: restyling to another design system.

## ADR-002: Keep npm
The repo already used npm and `package-lock.json`. Switching to pnpm would churn the lockfile for no product gain. Lockfile URLs must stay on registry.npmjs.org.

## ADR-003: Apollo `MockedProvider` and a network-level fake for tests
Component tests use `MockedProvider` with the generated documents; the Playwright flow replaces `**/graphql` with an in-memory fake and aborts every other external request, so no test can reach a real API. Rejected: MSW (an extra dependency for the same coverage).

## ADR-004: Hand-written operations stay, drift is tested
`src/graphql/queries.ts` and `mutations.ts` feed graphql-codegen; the app runs the generated documents. A test asserts both print identically. Regenerating needs the live schema, so it is not part of CI.

## ADR-005: Drag needs 5px of movement
Without an activation constraint the drag sensor swallowed the click on a card's menu button. `PointerSensor` now uses `distance: 5`.

## ADR-006: A drop saves one task
A drop sends one update mutation with the new status and a `position` halfway between the new neighbours (the schema types it as a float). The board sorts by `position`. Rejected: renumbering the column, which needs one mutation per card. Known limit: tasks that share the same position cannot be separated by a midpoint, so an API that returns ties needs a renumbering step.
