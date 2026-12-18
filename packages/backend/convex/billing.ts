import { StripeSubscriptions } from "@convex-dev/stripe";
import Stripe from "stripe";
import { v } from "convex/values";
import { action, env, query } from "./_generated/server";
import { components } from "./_generated/api";
import { authComponent, getApplicationOrigin } from "./auth";

// Subscription plans sold through Stripe Checkout. Each plan points to a
// Stripe price by its lookup key, set on the price in the Stripe dashboard, so
// the same code works in test and live mode. Only these plans can be bought.
export const billingPlans = [{ name: "pro", lookupKey: "pro_monthly" }] as const;

const vPlanName = v.union(...billingPlans.map((plan) => v.literal(plan.name)));

const subscriptionValidator = v.object({
  plan: v.union(v.string(), v.null()),
  status: v.string(),
  currentPeriodEnd: v.number(),
  cancelAtPeriodEnd: v.boolean(),
});

function stripeSdk() {
  if (!env.STRIPE_SECRET_KEY) throw new Error("Stripe billing is not configured.");
  return new Stripe(env.STRIPE_SECRET_KEY);
}

function stripeComponent() {
  return new StripeSubscriptions(components.stripe, {
    STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY,
  });
}

// The component mirrors Stripe through the signed webhook. Access is read from
// that mirror, never from a checkout redirect.
export const getCurrentSubscription = query({
  args: {},
  returns: v.union(subscriptionValidator, v.null()),
  handler: async (ctx) => {
    const user = await authComponent.getAuthUser(ctx);
    const subscriptions = await ctx.runQuery(
      components.stripe.public.listSubscriptionsByUserId,
      { userId: user._id },
    );
    const current = subscriptions.find((subscription) =>
      ["active", "trialing"].includes(subscription.status),
    );
    if (!current) return null;
    return {
      plan: typeof current.metadata?.plan === "string" ? current.metadata.plan : null,
      status: current.status,
      currentPeriodEnd: current.currentPeriodEnd,
      cancelAtPeriodEnd: current.cancelAtPeriodEnd,
    };
  },
});

export const generateCheckoutLink = action({
  args: { plan: vPlanName },
  returns: v.object({ url: v.string() }),
  handler: async (ctx, { plan }) => {
    const user = await authComponent.getAuthUser(ctx);
    const subscriptions = await ctx.runQuery(
      components.stripe.public.listSubscriptionsByUserId,
      { userId: user._id },
    );
    if (
      subscriptions.some(
        (subscription) =>
          subscription.status !== "canceled" && subscription.status !== "incomplete_expired",
      )
    )
      throw new Error("Manage your existing subscription from the customer portal.");

    const lookupKey = billingPlans.find((candidate) => candidate.name === plan)!.lookupKey;
    const prices = await stripeSdk().prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
    const price = prices.data[0];
    if (!price?.recurring) throw new Error(`No active recurring Stripe price has the lookup key "${lookupKey}".`);

    const client = stripeComponent();
    // Match by the stable Better Auth ID only; never reuse another account by email.
    const { customerId } = await client.getOrCreateCustomer(ctx, {
      userId: user._id,
      email: user.email,
      name: user.name,
      matchByEmail: false,
    });
    const origin = getApplicationOrigin();
    const checkout = await client.createCheckoutSession(ctx, {
      priceId: price.id,
      customerId,
      mode: "subscription",
      successUrl: `${origin}/app/billing/success`,
      cancelUrl: `${origin}/app/billing`,
      metadata: { userId: user._id, plan },
      subscriptionMetadata: { userId: user._id, plan },
    });
    if (!checkout.url) throw new Error("Stripe did not provide a checkout URL.");
    return { url: checkout.url };
  },
});

export const generateCustomerPortalUrl = action({
  args: {},
  returns: v.object({ url: v.string() }),
  handler: async (ctx) => {
    const user = await authComponent.getAuthUser(ctx);
    const customer = await ctx.runQuery(components.stripe.public.getCustomerByUserId, {
      userId: user._id,
    });
    if (!customer) throw new Error("No billing account exists for this user.");
    return await stripeComponent().createCustomerPortalSession(ctx, {
      customerId: customer.stripeCustomerId,
      returnUrl: `${getApplicationOrigin()}/app/billing`,
    });
  },
});
