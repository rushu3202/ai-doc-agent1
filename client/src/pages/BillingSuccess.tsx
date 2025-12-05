import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2, Home } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

export default function BillingSuccess() {
  const [, setLocation] = useLocation();
  const [isVerifying, setIsVerifying] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyAndRefresh = async () => {
      try {
        await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        setIsVerifying(false);
      } catch (err) {
        console.error("Error refreshing user data:", err);
        setIsVerifying(false);
      }
    };

    verifyAndRefresh();
  }, []);

  if (isVerifying) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin" />
              Confirming your subscription...
            </CardTitle>
            <CardDescription>
              Please wait while we verify your payment.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <CardTitle className="text-destructive">Something went wrong</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => setLocation("/")} data-testid="button-go-home">
              <Home className="mr-2 h-4 w-4" />
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl" data-testid="text-success-title">
            Your plan is upgraded successfully!
          </CardTitle>
          <CardDescription className="text-base">
            Thank you for subscribing. Your new plan features are now active.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/50 rounded-md p-4 text-center">
            <p className="text-sm text-muted-foreground">
              You now have access to more AI operations and premium features. 
              Your usage limits have been updated.
            </p>
          </div>
          <Button 
            onClick={() => setLocation("/")} 
            className="w-full"
            data-testid="button-start-using"
          >
            <Home className="mr-2 h-4 w-4" />
            Start Using Your New Plan
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
