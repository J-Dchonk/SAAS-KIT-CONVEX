import { createFileRoute } from "@tanstack/react-router";
import { planNames } from "@/components/billing/plans";
import { PricingCard } from "@/components/billing/pricing-card";
import { useBillingPortal, useCheckout, useSubscription } from "@/components/billing/use-billing";
import { requireAuthenticatedRoute } from "@/lib/route-auth";

export const Route = createFileRoute("/_auth/app/billing/")({
  component: RouteComponent,
  beforeLoad: ({ context }) => requireAuthenticatedRoute(context),
});

function RouteComponent() {
  const subscription = useSubscription();
  const checkout = useCheckout();
  const portal = useBillingPortal();
  const error = subscription.error ?? checkout.error ?? portal.error;

  return (
    <div className="container mx-auto py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-4">Choisissez votre offre</h1>
        <p className="text-muted-foreground">Paiement sécurisé par Stripe, résiliable à tout moment.</p>
      </div>
      {error && <p className="mb-6 text-center text-sm text-destructive">{error.message}</p>}
      {subscription.isPending ? (
        <p className="text-center text-muted-foreground">Chargement…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {planNames.map((name) => (
            <PricingCard
              key={name}
              plan={name}
              currentPlan={subscription.data ? (subscription.data.plan ?? name) : null}
              status={subscription.data?.status ?? null}
              onSubscribe={() => checkout.mutate(name)}
              onManage={() => portal.mutate()}
              isPending={checkout.isPending || portal.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
