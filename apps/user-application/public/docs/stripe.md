# Stripe billing with Convex

## Architecture

Billing uses the official [Convex Stripe component](https://github.com/get-convex/stripe) (`@convex-dev/stripe`). It stores Stripe customers, subscriptions, invoices and payments in its own isolated tables, kept in sync by a signed webhook.

```text
/app/billing (pricing card)
  -> Convex action api.billing.generateCheckoutLink -> Stripe customer + Checkout session
  -> Stripe hosted Checkout
  -> signed webhook at <CONVEX_SITE_URL>/stripe/webhook -> component tables
  -> reactive api.billing.getCurrentSubscription query updates the UI
```

Access is read from the component's tables, which only the signed webhook writes. A redirect back from Checkout never grants access by itself.

| File | Role |
| --- | --- |
| `packages/backend/convex/billing.ts` | The plans sold, Checkout, Billing Portal and current subscription |
| `packages/backend/convex/http.ts` | The webhook route |
| `packages/backend/convex/convex.config.ts` | Installs the component and declares the Stripe variables |
| `apps/user-application/src/routes/_auth/app/billing/` | Pricing, success and Billing Portal routes |
| `apps/user-application/src/components/billing/plans.ts` | Labels and prices shown on the pricing card |

## Create the price in Stripe

1. In the Stripe dashboard, switch to a **test** environment.
2. Create a product (for example "Pro") with a recurring price.
3. On that price, set the **lookup key** `pro_monthly`.

The lookup key is the only link between the code and Stripe. The same key works in test and live mode, so no price ID lives in the code or the environment. Only the plans listed in `billingPlans` can be bought.

To sell another plan, add it to `billingPlans` in `packages/backend/convex/billing.ts`, give its Stripe price the matching lookup key, and add its labels to `apps/user-application/src/components/billing/plans.ts`.

## Configure the keys

Set the values on the Convex deployment, never in frontend files:

```bash
pnpm --filter @repo/backend exec convex env set STRIPE_SECRET_KEY sk_test_...
pnpm --filter @repo/backend exec convex env set STRIPE_WEBHOOK_SECRET whsec_...
```

`SITE_URL` must also be set: it is the only origin used for the Checkout and portal return URLs. Use a test key on the development deployment and a live key only on production.

## Configure the webhook

Create a webhook endpoint in the same Stripe environment as the key and price:

```text
https://your-deployment.convex.site/stripe/webhook
```

Subscribe to the events handled by the installed component version (0.2.0):

```text
customer.created
customer.updated
customer.deleted
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
checkout.session.completed
checkout.session.async_payment_succeeded
checkout.session.async_payment_failed
invoice.created
invoice.finalized
invoice.updated
invoice.paid
invoice.payment_succeeded
invoice.payment_failed
payment_intent.succeeded
charge.refunded
```

Copy the endpoint's signing secret into `STRIPE_WEBHOOK_SECRET`. Use a separate endpoint for the production deployment.

## Checkout and identity

`api.billing.generateCheckoutLink` accepts only a plan name from `billingPlans`. It finds the Stripe price by lookup key, links the Stripe customer to the Better Auth user ID (never by email), and stores the user ID and plan in the subscription metadata. A user who already has a subscription is sent to the portal instead of a second Checkout.

## Customer portal

The "Gérer l’abonnement" button opens `/app/billing/portal`, which calls `api.billing.generateCustomerPortalUrl` and redirects to Stripe. Activate and configure the portal in the Stripe dashboard (Settings → Billing → Customer portal).

## Using the subscription in the app

In a Convex function, read the component's tables with the user's ID:

```ts
const subscriptions = await ctx.runQuery(components.stripe.public.listSubscriptionsByUserId, {
  userId: user._id,
});
const active = subscriptions.find((sub) => ["active", "trialing"].includes(sub.status));
```

Check access in the Convex function that serves the paid feature; never trust a value sent by the browser.

## Taxes and invoices

With Stripe you are the seller: VAT and other taxes are your responsibility. [Stripe Tax](https://docs.stripe.com/tax) can calculate and collect them (paid option). Check your obligations with your accountant before selling to consumers in several countries.

## Troubleshooting

- **Checkout error "No active recurring Stripe price":** the lookup key does not match `billingPlans`, or the price belongs to another Stripe environment.
- **Payment succeeds but the success page keeps waiting:** the webhook does not reach Convex. Check the endpoint URL, its events, and that `STRIPE_WEBHOOK_SECRET` matches it.
- **"Stripe billing is not configured":** `STRIPE_SECRET_KEY` is missing on this Convex deployment.
- **Portal error "No billing account":** the user has never subscribed.
