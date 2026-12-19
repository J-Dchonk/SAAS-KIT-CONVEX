/// <reference types="vite/client" />
// Offline billing checks: Better Auth and the Stripe component run in
// convex-test. Nothing here calls Stripe.
import betterAuthTest from "@convex-dev/better-auth/test";
import stripeTest from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { api, components } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function createTestBackend() {
  const backend = convexTest(schema, modules);
  betterAuthTest.register(backend);
  stripeTest.register(backend);
  return backend;
}

async function createUser(backend: ReturnType<typeof createTestBackend>, key: string) {
  const now = Date.now();
  const user = await backend.run((ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: "user",
        data: { name: `User ${key}`, email: `${key}@example.com`, emailVerified: true, createdAt: now, updatedAt: now },
      },
    }),
  );
  const session = await backend.run((ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: "session",
        data: { token: `token-${key}`, userId: user._id, createdAt: now, updatedAt: now, expiresAt: now + 60_000 },
      },
    }),
  );
  return { userId: user._id as string, client: backend.withIdentity({ subject: user._id, sessionId: session._id }) };
}

// What the signed webhook stores when Stripe reports a subscription.
async function mirrorSubscription(
  backend: ReturnType<typeof createTestBackend>,
  userId: string,
  status: string,
) {
  await backend.run((ctx) =>
    ctx.runMutation(components.stripe.private.handleSubscriptionCreated, {
      stripeSubscriptionId: `sub_${userId}`,
      stripeCustomerId: `cus_${userId}`,
      status,
      currentPeriodEnd: Date.now() + 30 * 86_400_000,
      cancelAtPeriodEnd: false,
      priceId: "price_pro",
      metadata: { userId, plan: "pro" },
    }),
  );
}

describe("billing", () => {
  it("rejects anonymous reads", async () => {
    const backend = createTestBackend();
    await expect(backend.query(api.billing.getCurrentSubscription, {})).rejects.toThrow("Unauthenticated");
  });

  it("grants nothing before the webhook has stored a subscription", async () => {
    const backend = createTestBackend();
    const { client } = await createUser(backend, "new");
    expect(await client.query(api.billing.getCurrentSubscription, {})).toBeNull();
  });

  it("reads the plan from the subscription stored by the webhook", async () => {
    const backend = createTestBackend();
    const { userId, client } = await createUser(backend, "paying");
    await mirrorSubscription(backend, userId, "active");
    expect(await client.query(api.billing.getCurrentSubscription, {})).toMatchObject({
      plan: "pro",
      status: "active",
    });
  });

  it("never shows one user's subscription to another", async () => {
    const backend = createTestBackend();
    const paying = await createUser(backend, "owner");
    const other = await createUser(backend, "other");
    await mirrorSubscription(backend, paying.userId, "active");
    expect(await other.client.query(api.billing.getCurrentSubscription, {})).toBeNull();
  });

  it("ignores a subscription that is not active", async () => {
    const backend = createTestBackend();
    const { userId, client } = await createUser(backend, "late");
    await mirrorSubscription(backend, userId, "incomplete");
    expect(await client.query(api.billing.getCurrentSubscription, {})).toBeNull();
  });

  it("sends a subscriber to the portal instead of a second checkout", async () => {
    const backend = createTestBackend();
    const { userId, client } = await createUser(backend, "twice");
    await mirrorSubscription(backend, userId, "active");
    await expect(client.action(api.billing.generateCheckoutLink, { plan: "pro" })).rejects.toThrow(
      "customer portal",
    );
  });

  it("refuses a plan that is not sold", async () => {
    const backend = createTestBackend();
    const { client } = await createUser(backend, "unknown");
    await expect(
      client.action(api.billing.generateCheckoutLink, { plan: "enterprise" as "pro" }),
    ).rejects.toThrow();
  });

  it("rejects a webhook that Stripe did not sign", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_offline");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_offline");
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    const backend = createTestBackend();
    const response = await backend.fetch("/stripe/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": "t=1,v1=forged" },
      body: JSON.stringify({ type: "customer.subscription.created", data: { object: {} } }),
    });
    expect(response.status).toBe(400);
    vi.unstubAllEnvs();
  });
});
