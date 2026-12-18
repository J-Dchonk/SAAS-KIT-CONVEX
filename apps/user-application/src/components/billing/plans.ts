import type { api } from "@repo/backend/convex/_generated/api";
import type { FunctionArgs } from "convex/server";

export type BillingPlanName = FunctionArgs<typeof api.billing.generateCheckoutLink>["plan"];

// What the pricing page shows for each plan sold in
// packages/backend/convex/billing.ts. Stripe holds the real price:
// keep these labels in step with the Stripe dashboard.
export const planCards: Record<
  BillingPlanName,
  { title: string; price: string; interval: string; description: string; features: string[] }
> = {
  pro: {
    title: "Pro",
    price: "19 €",
    interval: "par mois",
    description: "Toutes les fonctionnalités de l’application.",
    features: ["Accès complet à l’espace connecté", "Support par e-mail", "Résiliable à tout moment"],
  },
};

export const planNames = Object.keys(planCards) as BillingPlanName[];
