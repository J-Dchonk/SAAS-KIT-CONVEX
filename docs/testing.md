# Relay testing standard

One standard for every pack: `scripts/` (node:test), `apps/user-application` (vitest, node + jsdom), `packages/backend` (vitest + convex-test, edge-runtime) and `packages/mcp` (vitest). It applies to people and agents alike. A test earns its place by catching a regression that a user, a tenant or production would feel. Anything else is cost.

## What a test must prove

Write a test when breaking the code would hurt someone and nothing else would catch it. The guarantees below always keep at least one test. Before you delete a test in these areas, check that another test still proves the guarantee:

- Authorization: sessions, roles, API keys, workspace and tenant isolation. An identifier from one workspace never reaches anything in another.
- Sending and consent: STOP and opt-out, refusals, caps per plan and per campaign, scheduling windows.
- Inbound edges: webhook signatures, idempotency, retries, dead letters, revision and concurrency conflicts.
- Data lifecycle: deletion, retention, RGPD departure and purge, exports. Secrets are never echoed or logged.
- Contracts: the REST API, MCP tools, parsers and serializers (CSV, phone numbers, templates), and Kerma messages.
- Release safety: the CI gate, environment and secret validation, the production build.
- UI behaviour a user acts on: what gets submitted, what is blocked or disabled, the error states that tell the user what to do, and the labels and focus that accessibility needs.
- Regressions: a test that names a real bug stays.

## What does not get a test

- Anything TypeScript already proves: that an export exists or is a function, required keys, a constant equal to its own literal, an enum echoed back, or a valid argument that a validator accepts.
- Trivial DOM: static copy, headings, icons, class names, a prop passed through, or a dialog that opens and closes with no logic of ours.
- Library behaviour: Base UI, TanStack, zod, Convex itself.
- Re-tests in the frontend of a rule the backend enforces. The frontend tests only its own branch: what it shows, what it disables, what it sends.
- History pins that only record a past decision, unless they guard production.
- Log wording that is not a user-facing contract.

## Shape

- **Matrices are a single test.** For a role, tenant or validation matrix, write one test that loops over a table with labelled assertions, such as `expect(result, \`${role} on ${fn}\`)`. Do not use `it.each` for matrices: the cases are data, not tests. Build the fixture once.
- **Flows are a single scenario.** Do not split one flow into step tests that each rebuild the same state.
- **Setup is cheap.** Use the smallest fixture that shows the rule. Size belongs to the load tests. Share setup with `beforeAll` when the tests do not mutate it, or give each test distinct ids.
- **No waiting.** Do not use real timers, sleeps or polling. Use `vi.useFakeTimers()` and `vi.setSystemTime()`, or call the scheduled function directly. In the UI, assert synchronously when the state is already there. Use `userEvent.setup({ delay: null })`, and use `fireEvent.change` or paste for long text.
- **Mock only the edges.** Mock Convex hooks in the UI, and HTTP, Meta, Twilio, AI providers and `npx convex`/`wrangler` stubs in scripts. Never mock the unit under test.
- **Names state the rule**, such as "refuses a STOP'd contact before its batch", not "works". The name is what an agent reads first when a test fails.
- **Silence on success.** The vitest configs set `silent: "passed-only"`: console output appears only for failing tests.

## Budgets

| Pack | Command | Inner-loop budget |
| --- | --- | --- |
| Scripts | `pnpm run test:scripts` | < 20 s (18 s on 19 December 2026) |
| Application | `pnpm --filter relay-app test` | < 25 s, no file over 3 s (21 s) |
| MCP | `pnpm --filter @relay/mcp test` | < 5 s (2 s) |
| Backend | `pnpm --filter @relay/backend test` | < 60 s, no file over 10 s (40 s) |
| Backend load | `pnpm --filter @relay/backend test:load` | release only |
| Backend PostgreSQL | `pnpm --filter @relay/backend test:postgres` | local, with a PostgreSQL |

If a file goes over its budget, shrink its fixture or merge its tests before you add more.

## Where tests run

- **Inner loop.** Run the file you are changing: `npx vitest run path/to/file.test.ts` in its package, or `node --test path` for scripts. Then run `pnpm test` before you open a PR.
- **Load tests** (`convex/campaigns/load*.test.ts`) prove that recap and launch stay within one Convex transaction's limits on 5,000 contacts. They are excluded from `pnpm test`. CI runs them for a pull request to `main`, a push on `main` and a manual run (`RELAY_LOAD_TESTS=1`). Run `pnpm --filter @relay/backend test:load` when you change campaign audiences, recap or launch.
- **Script tests** are discovered by glob (`scripts/**/*.test.mjs`). A new file runs without being registered anywhere.
