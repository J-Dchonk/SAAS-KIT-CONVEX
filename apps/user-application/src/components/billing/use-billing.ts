import { convexQuery, useConvexAction } from "@convex-dev/react-query";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@repo/backend/convex/_generated/api";
import type { BillingPlanName } from "./plans";

// The subscription comes from the Stripe component's mirror, which only the
// signed webhook writes. Convex pushes the change as soon as it lands.
export function useSubscription() {
  return useQuery(convexQuery(api.billing.getCurrentSubscription, {}));
}

export function useCheckout() {
  const generateCheckoutLink = useConvexAction(api.billing.generateCheckoutLink);
  return useMutation({
    mutationFn: async (plan: BillingPlanName) => {
      const { url } = await generateCheckoutLink({ plan });
      window.location.href = url;
    },
  });
}

// The portal opens through a server route that records the PostHog event.
export function useBillingPortal() {
  return useMutation({
    mutationFn: async () => {
      window.location.href = "/app/billing/portal";
    },
  });
}
