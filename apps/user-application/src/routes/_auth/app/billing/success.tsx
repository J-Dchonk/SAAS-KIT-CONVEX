import { createFileRoute } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useSubscription } from "@/components/billing/use-billing";
import { Button } from "@/components/ui/button";
import { requireAuthenticatedRoute } from "@/lib/route-auth";

export const Route = createFileRoute("/_auth/app/billing/success")({
  beforeLoad: ({ context }) => requireAuthenticatedRoute(context),
  component: RouteComponent,
});

// Stripe sends the customer here after Checkout. Access is confirmed only once
// the webhook has stored the subscription, so this page waits for it.
function RouteComponent() {
  const nav = Route.useNavigate();
  const { data, error } = useSubscription();
  const status = error ? "error" : data ? "success" : "processing";

  const content = {
    success: {
      icon: <CheckCircle2 className="w-16 h-16 text-primary" />,
      title: "Paiement confirmé !",
      description: "Votre abonnement a bien été activé.",
    },
    error: {
      icon: <AlertCircle className="w-16 h-16 text-destructive" />,
      title: "Erreur de traitement du paiement",
      description: "Le paiement n’a pas pu être confirmé. Veuillez contacter l’assistance.",
    },
    processing: {
      icon: <Loader2 className="w-12 h-12 text-primary animate-spin" />,
      title: "Traitement de votre paiement",
      description: "Nous attendons la confirmation de Stripe. Cela peut prendre quelques instants…",
    },
  }[status];

  return (
    <div className="h-full flex flex-col items-center justify-center bg-background px-6 py-12">
      <div className="max-w-lg w-full text-center space-y-8">
        <div className="flex justify-center">{content.icon}</div>
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">{content.title}</h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">{content.description}</p>
        </div>
        {status === "success" && (
          <Button onClick={() => nav({ to: "/app" })} size="lg" className="px-8 py-3">
            Continuer vers le tableau de bord
          </Button>
        )}
        {status === "error" && (
          <Button onClick={() => nav({ to: "/app/billing" })} size="lg" className="px-6">
            Retour aux offres
          </Button>
        )}
      </div>
    </div>
  );
}
