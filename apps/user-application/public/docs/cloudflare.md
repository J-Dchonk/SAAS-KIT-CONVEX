# Cloudflare Worker

## Responsibility

The `jd-convex-start-app` Worker serves TanStack Start SSR, static assets, public pages, and the Better Auth proxy route. Convex owns the database and backend functions.

The application creates one passive Convex client at the root. Public pages make no request until a component calls a public Convex function. Better Auth and token retrieval remain limited to `/app` and `/api/auth/*`.

## Configuration

The Worker is configured in `apps/user-application/cloudflare.config.ts` and run with the Cloudflare CLI (`cf`), installed in the project. The file holds the Worker name, runtime settings and the names of the secrets the Worker reads, never their values.

```ts
export default defineConfig({
  worker: {
    name: "jd-convex-start-app",
    entrypoint: "./src/server.ts",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    env: {
      POSTHOG_API_KEY: bindings.secret(),
      POSTHOG_HOST: bindings.secret(),
    },
  },
});
```

Locally, `pnpm dev` reads those secrets from `apps/user-application/.env`. In production, set each one once with `pnpm --filter jd-convex-start-app exec cf workers secrets update <NAME>`. After adding a binding or secret, run `pnpm --filter jd-convex-start-app types` to regenerate the Worker types.

`cf` reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the CI environment. For a manual deployment, sign in once with `pnpm --filter jd-convex-start-app exec cf auth login`.

`apps/user-application/wrangler.jsonc` is kept only as a rollback until the first `cf` deployment succeeds; `cf` ignores it.

## Production build guard

Run the guarded deployment from the repository root:

```bash
pnpm run deploy:user-application
```

The command validates both Convex Cloud URLs, builds the Worker with `cf build`, checks the output in `apps/user-application/.cloudflare/output` for loopback URLs and local secret values, then uploads that same output with `cf deploy --prebuilt`. A local Convex URL or a leaked value stops the command before anything is uploaded.

## Troubleshooting

- A 500 on every route usually means the public Convex URL is missing from the production build or auth work escaped the `/app` boundary.
- A 500 only under `/app` usually means the Convex Cloud URLs, deployment, or Better Auth environment is missing.
- An OAuth callback error usually means `SITE_URL` and the Google authorized redirect URI do not match the Worker origin.
- Inspect runtime failures with `pnpm --filter jd-convex-start-app exec cf observability tail --worker jd-convex-start-app`.
