import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ArrowLeft } from "lucide-react";
import { UpgradeButton } from "@/components/UpgradeButton";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

const plans = [
  {
    id: "free",
    name: "Free",
    price: "0",
    description: "Perfect for trying out the platform",
    features: ["20 operations per month", "All file formats", "Basic AI operations", "Export to Markdown"],
  },
  {
    id: "basic",
    name: "Basic",
    price: "9",
    description: "For individuals who need more power",
    features: ["100 operations per month", "All file formats", "All AI operations", "Export to all formats", "Priority processing"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "29",
    description: "For professionals and teams",
    features: ["500 operations per month", "All file formats", "All AI operations", "Export to all formats", "Priority support", "Custom templates"],
    popular: true,
  },
  {
    id: "business",
    name: "Business",
    price: "79",
    description: "For organizations with high volume needs",
    features: ["Unlimited operations", "All file formats", "All AI operations", "Export to all formats", "24/7 support", "Custom integrations", "Team management"],
  },
];

export default function Pricing() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const currentPlan = user?.subscriptionTier || "free";

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold" data-testid="text-pricing-title">
            Choose Your Plan
          </h1>
          <p className="mt-4 text-muted-foreground">
            {currentPlan === "free" 
              ? "Upgrade to unlock more AI operations and premium features"
              : `You're currently on the ${currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} plan`
            }
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const isCurrentPlan = plan.id === currentPlan;
            const canUpgrade = plan.id !== "free" && !isCurrentPlan && 
              (currentPlan === "free" || 
               (currentPlan === "basic" && (plan.id === "pro" || plan.id === "business")) ||
               (currentPlan === "pro" && plan.id === "business"));

            return (
              <Card 
                key={plan.id} 
                className={`${plan.popular ? "border-primary shadow-lg" : ""} ${isCurrentPlan ? "border-2 border-primary" : ""}`}
              >
                {plan.popular && !isCurrentPlan && (
                  <div className="rounded-t-lg bg-primary px-4 py-1 text-center text-sm font-medium text-primary-foreground">
                    Most Popular
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="rounded-t-lg bg-primary px-4 py-1 text-center text-sm font-medium text-primary-foreground">
                    Current Plan
                  </div>
                )}
                <CardHeader>
                  <CardTitle>{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">{plan.price === "0" ? "Free" : `£${plan.price}`}</span>
                    {plan.price !== "0" && <span className="text-muted-foreground">/month</span>}
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  
                  {isCurrentPlan ? (
                    <Button 
                      className="mt-6 w-full" 
                      variant="secondary"
                      disabled
                      data-testid={`button-current-${plan.id}`}
                    >
                      Current Plan
                    </Button>
                  ) : canUpgrade ? (
                    <UpgradeButton 
                      plan={plan.id as "basic" | "pro" | "business"}
                      variant={plan.popular ? "default" : "outline"}
                      className="mt-6 w-full"
                    />
                  ) : (
                    <Button 
                      className="mt-6 w-full" 
                      variant="outline"
                      disabled
                      data-testid={`button-${plan.id}`}
                    >
                      {plan.id === "free" ? "Free Plan" : "Not Available"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            All plans include secure document processing and data protection.
            Cancel anytime. Questions? Contact support.
          </p>
        </div>
      </div>
    </div>
  );
}
