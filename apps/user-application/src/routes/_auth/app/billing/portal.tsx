import { createFileRoute } from "@tanstack/react-router";
import { api } from "@repo/backend/convex/_generated/api";
import { createPostHogClient } from "@/lib/posthog";

// Opens the Stripe Billing Portal created by the Convex Stripe component.
export const Route = createFileRoute("/_auth/app/billing/portal")({
  server: {
    handlers: {
      GET: async () => {
        const { fetchAuthAction, fetchAuthQuery } = await import("@/lib/auth-server");
        const posthog = createPostHogClient();
        try {
          const [user, portal] = await Promise.all([
            fetchAuthQuery(api.auth.getAuthUser, {}),
            fetchAuthAction(api.billing.generateCustomerPortalUrl, {}),
          ]);
          // Never send the portal URL: it is a bearer link to the billing session.
          posthog?.capture({ distinctId: user._id, event: "customer_portal_opened" });
          return new Response(null, { status: 302, headers: { Location: portal.url } });
        } catch (err) {
          posthog?.captureException(err);
          throw err;
        } finally {
          await posthog?.shutdown();
        }
      },
    },
  },
});
