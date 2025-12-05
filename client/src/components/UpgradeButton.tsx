import { Button } from "@/components/ui/button";
import { Loader2, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface UpgradeButtonProps {
  plan: "basic" | "pro" | "business";
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
  children?: React.ReactNode;
}

export function UpgradeButton({ 
  plan, 
  variant = "default", 
  size = "default",
  className = "",
  children 
}: UpgradeButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleUpgrade = async () => {
    setIsLoading(true);
    
    try {
      const response = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ plan }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.details || "Failed to create checkout session");
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (error) {
      console.error("Upgrade error:", error);
      toast({
        title: "Upgrade Failed",
        description: error instanceof Error ? error.message : "Failed to start upgrade process. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const planLabels = {
    basic: "Basic",
    pro: "Pro",
    business: "Business",
  };

  return (
    <Button 
      onClick={handleUpgrade} 
      disabled={isLoading}
      variant={variant}
      size={size}
      className={className}
      data-testid={`button-upgrade-${plan}`}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        children || (
          <>
            Upgrade to {planLabels[plan]}
            <ArrowUpRight className="ml-2 h-4 w-4" />
          </>
        )
      )}
    </Button>
  );
}
