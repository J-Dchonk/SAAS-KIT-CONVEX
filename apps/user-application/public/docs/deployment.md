# Deployment

## Release order

Deploy the backend before the frontend:

1. Validate, test, and build the workspace.
2. Deploy Convex functions and schema to Convex Cloud.
3. Build the frontend with that deployment's public URLs.
4. Deploy the Worker to Cloudflare.
5. Smoke-test `/`, `/docs`, `/app`, and the OAuth callback.

## Release owner

The template intentionally ships without a provider-specific pipeline. Choose exactly one system to own production releases: GitHub Actions, GitLab CI, Cloudflare, another CI service, or a controlled manual process. That release owner should perform:

```text
install
  -> typecheck
  -> tests
  -> production build
  -> Convex Cloud deploy
  -> Cloudflare Worker deploy
```

Do not configure a second automatic deploy for the same production environment. Competing systems can publish different commits or build with different variables.

Convex uses `CONVEX_DEPLOY_KEY` for non-interactive authentication, while the Cloudflare CLI (`cf`) uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in CI. An operator deploying manually may use a session opened with `cf auth login`. `VITE_CONVEX_URL`, `VITE_CONVEX_SITE_URL`, `SITE_URL`, `GOOGLE_CLIENT_ID`, and `CLOUDFLARE_ACCOUNT_ID` are configuration rather than application secrets.

## Provider-neutral commands

Inject the production variables and secrets with your runner's native mechanism, then run:

```bash
pnpm install --frozen-lockfile
pnpm run validate:deployment-env
pnpm typecheck
pnpm test
pnpm build
pnpm deploy:backend
pnpm deploy:user-application
```

Before the first release, or whenever server-side values change, configure the Convex Cloud environment using the commands in [Environments](/docs/environments). `pnpm deploy:backend` uses an interactive Convex login when run by an operator or `CONVEX_DEPLOY_KEY` when supplied by CI. `pnpm deploy:user-application` validates the public production Convex URLs and checks the built output before `cf` uploads it.

The build itself runs the artifact leak check. It fails if generated output contains loopback Convex endpoints or known private variable values. Never edit `dist` or `.cloudflare` output manually; rebuild from source instead.

## Post-deployment checks

```bash
curl --fail https://your-worker.example.com/
curl --fail https://your-worker.example.com/docs
curl --head https://your-worker.example.com/app
```

The first two checks must succeed even if Convex is unavailable. `/app` may show the login screen, redirect, or report a private-backend configuration error, but it must never expose private data without a valid backend identity.
