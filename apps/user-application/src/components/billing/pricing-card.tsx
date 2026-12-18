import { Check } from "lucide-react";
import type { BillingPlanName } from "./plans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { planCards } from "./plans";

interface PricingCardProps {
  plan: BillingPlanName;
  currentPlan: string | null;
  status: string | null;
  onSubscribe: () => void;
  onManage: () => void;
  isPending: boolean;
}

export function PricingCard({ plan, currentPlan, status, onSubscribe, onManage, isPending }: PricingCardProps) {
  const card = planCards[plan];
  const isCurrent = currentPlan === plan;

  return (
    <Card className="relative">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">{card.title}</CardTitle>
          {isCurrent && <Badge>Offre actuelle</Badge>}
        </div>
        <CardDescription>{card.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <div className="text-3xl font-bold">{card.price}</div>
          <div className="text-sm text-muted-foreground">{card.interval}</div>
        </div>
        <div className="space-y-3 mb-6">
          {card.features.map((feature) => (
            <div key={feature} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span className="text-sm">{feature}</span>
            </div>
          ))}
        </div>
        {currentPlan ? (
          <div className="space-y-2">
            {isCurrent && status && (
              <p className="text-center text-sm text-muted-foreground">Statut : {status}</p>
            )}
            <Button onClick={onManage} disabled={isPending} className="w-full" size="lg" variant="outline">
              Gérer l’abonnement
            </Button>
          </div>
        ) : (
          <Button onClick={onSubscribe} disabled={isPending} className="w-full" size="lg">
            Commencer
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
