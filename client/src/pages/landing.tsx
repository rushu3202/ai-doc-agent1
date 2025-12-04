import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { FileText, Sparkles, ArrowRight, Check, Zap, Shield, Clock, Users } from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Analysis",
    description: "Summarize, extract key points, and generate reports with advanced AI technology.",
  },
  {
    icon: FileText,
    title: "Multiple Formats",
    description: "Support for PDF, Word, Excel, PowerPoint, images, and plain text files.",
  },
  {
    icon: Zap,
    title: "Batch Processing",
    description: "Process up to 10 documents at once to save time on bulk operations.",
  },
  {
    icon: Clock,
    title: "Instant Results",
    description: "Get insights from your documents in seconds, not hours.",
  },
];

const plans = [
  {
    name: "Free",
    price: "0",
    description: "Perfect for trying out the platform",
    features: ["20 operations per month", "All file formats", "Basic AI operations", "Export to Markdown"],
    buttonText: "Get Started",
    popular: false,
  },
  {
    name: "Basic",
    price: "9",
    description: "For individuals who need more power",
    features: ["100 operations per month", "All file formats", "All AI operations", "Export to all formats", "Priority processing"],
    buttonText: "Coming Soon",
    popular: false,
    disabled: true,
  },
  {
    name: "Pro",
    price: "29",
    description: "For professionals and teams",
    features: ["500 operations per month", "All file formats", "All AI operations", "Export to all formats", "Priority support", "Custom templates"],
    buttonText: "Coming Soon",
    popular: true,
    disabled: true,
  },
  {
    name: "Business",
    price: "79",
    description: "For organizations with high volume needs",
    features: ["Unlimited operations", "All file formats", "All AI operations", "Export to all formats", "24/7 support", "Custom integrations", "Team management"],
    buttonText: "Coming Soon",
    popular: false,
    disabled: true,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            <span className="font-semibold">AI Document Agent</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild data-testid="button-login">
              <a href="/api/login">Sign In</a>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="py-20 md:py-32">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Transform Your Documents with{" "}
              <span className="text-primary">AI Power</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Upload any document and let our AI analyze, summarize, and extract insights instantly.
              Save hours of manual reading and processing.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button size="lg" asChild data-testid="button-get-started">
                <a href="/api/login">
                  Get Started Free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t bg-muted/50 py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-center text-3xl font-bold">Powerful Features</h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
              Everything you need to work smarter with your documents
            </p>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <Card key={feature.title} className="text-center">
                  <CardHeader>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-center text-3xl font-bold">Simple, Transparent Pricing</h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
              Start free and upgrade as you grow
            </p>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((plan) => (
                <Card 
                  key={plan.name} 
                  className={plan.popular ? "border-primary shadow-lg" : ""}
                >
                  {plan.popular && (
                    <div className="rounded-t-lg bg-primary px-4 py-1 text-center text-sm font-medium text-primary-foreground">
                      Most Popular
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
                          <Check className="h-4 w-4 text-primary" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button 
                      className="mt-6 w-full" 
                      variant={plan.popular ? "default" : "outline"}
                      disabled={plan.disabled}
                      asChild={!plan.disabled}
                      data-testid={`button-plan-${plan.name.toLowerCase()}`}
                    >
                      {plan.disabled ? (
                        <span>{plan.buttonText}</span>
                      ) : (
                        <a href="/api/login">{plan.buttonText}</a>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t bg-muted/50 py-20">
          <div className="container mx-auto px-4 text-center">
            <Shield className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-4 text-3xl font-bold">Secure & Private</h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
              Your documents are processed securely and never shared. We use industry-standard encryption
              and your files are automatically deleted after processing.
            </p>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
              Join thousands of users who are already saving time with AI-powered document processing.
            </p>
            <Button size="lg" className="mt-8" asChild data-testid="button-cta-signup">
              <a href="/api/login">
                Start Free Today
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>AI Document Agent - Powered by OpenAI</p>
        </div>
      </footer>
    </div>
  );
}
