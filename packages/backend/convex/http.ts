import { registerRoutes } from "@convex-dev/stripe";
import { httpRouter } from "convex/server";
import { components } from "./_generated/api";
import { env } from "./_generated/server";
import { authComponent, createAuth } from "./auth";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);
// Signed Stripe webhook, on the Convex site URL: <CONVEX_SITE_URL>/stripe/webhook.
registerRoutes(http, components.stripe, {
  webhookPath: "/stripe/webhook",
  STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET,
});

export default http;
