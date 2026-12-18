import { bindings, defineConfig } from "cf/config";

// Worker settings for jd-convex-start-app. VITE_CONVEX_* values are inlined at
// build time from the environment; the secrets below are read at runtime:
// `apps/user-application/.env` locally, `cf workers secrets update <NAME>` in production.
export default defineConfig({
	worker: {
		name: "jd-convex-start-app",
		compatibilityDate: "2025-09-02",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./src/server.ts",
		observability: {
			enabled: true,
		},
		env: {
			// PostHog analytics (server-side events)
			POSTHOG_API_KEY: bindings.secret(),
			POSTHOG_HOST: bindings.secret(),
		},
	},
});
