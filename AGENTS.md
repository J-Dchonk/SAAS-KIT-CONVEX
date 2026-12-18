# Repository Instructions

## Branch and PR Workflow

Use `staging` as the integration branch. Start feature branches from the latest `staging`; isolated worktrees may live under `.worktrees/<branch-name>`. Keep PRs small and reviewable, target `staging`, and keep unrelated features on separate branches. After a dependency merges, update active branches from `staging`. Promote `staging` to `main` only for releases.

## Repository Architecture

This is a pnpm monorepo with two intentional boundaries:

- `apps/user-application`: `jd-convex-start-app`, the TanStack Start user-facing application deployed on Cloudflare. It owns UI, SSR, TanStack Server Functions, authentication-facing application logic, and the existing billing experience.
- `packages/backend`: `@repo/backend`, the Convex backend. It owns the database, queries, mutations, actions, HTTP Actions, Better Auth persistence, Stripe synchronization, and scheduled or asynchronous backend work.

The frontend has one passive Convex client at the root. Public routes stay independent from Better Auth and Convex tokens, and may call public Convex functions directly. Keep Better Auth and token retrieval inside `/app`; keep validation, authorization, and abuse controls in each relevant Convex function.

Demo and example files are intentional teaching/reference material in the template. Do not remove them unless explicitly requested.

Downstream applications created from this template may remove demo UI and examples once equivalent production implementations exist.

## Billing

Stripe through its official integration: the `@convex-dev/stripe` component, used in `packages/backend/convex/billing.ts`. Never write a custom Stripe webhook or store card data. Access is granted from the subscription stored by the signed webhook, never from a Checkout redirect. Plans are linked to Stripe prices by lookup key in `billingPlans` in `packages/backend/convex/billing.ts`. See `apps/user-application/public/docs/stripe.md`.

## Commands

Run commands from the repository root unless stated otherwise.

```bash
pnpm run setup
pnpm run dev:user-application
pnpm run dev:backend
pnpm run deploy:user-application
pnpm run deploy:backend

pnpm dev
pnpm build
pnpm typecheck
pnpm test

pnpm skills:sync
```

`pnpm test` runs the repository's automated checks. Production releases must have one designated owner: a CI/CD pipeline or an explicitly initiated manual release, never two competing deployment systems.

## Convex

Convex is the single primary backend and data platform in this variant. Do not add PostgreSQL, Drizzle, or another fallback data layer. Read `packages/backend/convex/_generated/ai/guidelines.md` before changing Convex functions. Run `pnpm dev:backend` for development code generation. Run `pnpm deploy:backend` only when deployment is explicitly requested.

## Data Tables

Use TanStack Table by default for application data tables that require table behavior.

Keep it in the frontend presentation layer and use the project's existing data and fetching architecture.

Do not introduce another table/data-grid library or a generic table abstraction unless an existing feature explicitly requires it.

## Source Inspection

When dependency source inspection is needed, fetch only the relevant package or repository with `npx opensrc`. Do not assume `opensrc/` is populated.

```bash
npx opensrc <package>
npx opensrc pypi:<package>
npx opensrc crates:<package>
npx opensrc <owner>/<repo>
```

## Web Tooling

Use the lightest reliable tool.

- Claude Code: use `WebFetch` for straightforward public page retrieval.
- OpenCode: use `webfetch` for direct public retrieval and `websearch` for search when available.
- Codex: use native `web_search` for web research/search; Codex has no tool named `WebFetch`.
- Cross-platform: use `agent-browser` for dynamic or client-rendered sites, interaction, authentication, stateful navigation, browser workflows, or when native fetch/search is insufficient.

## Cloudflare CLI

When interacting with Cloudflare, use the `cf` CLI unless the project has a Wrangler configuration file.

While an app has a `wrangler.jsonc`, `wrangler.json`, or `wrangler.toml` and no `cloudflare.config.ts`, keep Wrangler for its `dev`, `build`, `types`, and `deploy` commands. Never run `cf dev`, `cf build`, or `cf deploy` there: in an unmigrated project they rewrite `package.json` and configuration files, without confirmation in CI. `cf` resource and account commands (DNS, zones, D1, KV, R2, observability) are fine alongside Wrangler. Run `cf migrate` only when explicitly requested.

## Documents and PDFs

Use the `convert-documents-to-markdown` skill for ordinary text extraction from supported documents (Word, PowerPoint, Excel, OpenDocument, RTF, EPUB, CSV), including text-readable PDFs. For large documents, write Markdown to disk and read only the relevant sections.

Use the `pdf-inspector` skill for PDF classification, scanned or mixed detection, OCR diagnosis, or incomplete extraction. Prefer structured classification, compact Markdown, and page selection when they reduce unnecessary context. When OCR is needed, prefer `pdf2md --ocr auto` so native text is preserved and only routed pages are OCRed.

Do not classify every PDF before ordinary `convert-documents-to-markdown` conversion. Use `pdftotext` only as a plain-text fallback when the normal document tools fail.

Use visual page inspection when the task depends on images, charts, diagrams, layout, or low-confidence OCR. Prefer local parsing and selective OCR.

## Task Delegation

Delegate only when context isolation, parallelism, or throughput materially benefit. Choose a lightweight model for mechanical work, a balanced model for scoped research or synthesis, and the strongest reasoning model for difficult tradeoffs. Avoid host-specific model names in durable instructions. The parent owns final synthesis and validation.

## Skill Architecture

`.agents/skills/` is the canonical physical source for project skills. `.claude/skills/` contains relative symlinks only. After adding or removing skills, run `pnpm skills:sync`.

Plans produced by `improve` and `improve-animations` belong in `plans/`. Internal durable knowledge belongs in `docs/`; application-rendered technical documentation belongs in `apps/user-application/public/docs/` and remains in English.

## Definition of Done

Run relevant executable validation: typecheck, build, real tests when they exist, and blast-radius or review checks when appropriate. Preserve existing `.env` files byte-for-byte. Do not claim success from static reasoning when executable checks exist.
