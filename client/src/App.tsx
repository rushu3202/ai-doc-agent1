import { useState, useCallback, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, LogOut, User as UserIcon, CreditCard } from "lucide-react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import LandingPage from "@/pages/landing";
import BillingSuccess from "@/pages/BillingSuccess";
import Pricing from "@/pages/Pricing";
import type { Document, DocumentHistoryItem } from "@shared/schema";

function AuthenticatedApp() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentHistoryItem[]>([]);
  const [activeDocument, setActiveDocument] = useState<Document | null>(null);

  const { data: serverDocuments } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
    enabled: !!user,
  });

  useEffect(() => {
    if (serverDocuments && serverDocuments.length > 0) {
      const historyItems: DocumentHistoryItem[] = serverDocuments.map((doc) => ({
        id: doc.id,
        filename: doc.filename,
        fileType: doc.fileType,
        uploadedAt: doc.uploadedAt,
      }));
      setDocuments((prev) => {
        const existingIds = new Set(prev.map((d) => d.id));
        const newDocs = historyItems.filter((d) => !existingIds.has(d.id));
        if (newDocs.length === 0) return prev;
        return [...newDocs, ...prev].slice(0, 20);
      });
    }
  }, [serverDocuments]);

  const handleDocumentUploaded = useCallback((doc: Document) => {
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.id !== doc.id);
      return [
        {
          id: doc.id,
          filename: doc.filename,
          fileType: doc.fileType,
          uploadedAt: doc.uploadedAt,
        },
        ...filtered,
      ].slice(0, 20);
    });
  }, []);

  const handleSelectDocument = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/documents/${id}`, { credentials: "include" });
      if (response.ok) {
        const doc = await response.json();
        setActiveDocument(doc);
      }
    } catch (error) {
      console.error("Failed to load document:", error);
    }
  }, []);

  const handleClearHistory = useCallback(() => {
    setDocuments([]);
    setActiveDocument(null);
  }, []);

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    const first = firstName?.charAt(0).toUpperCase() || "";
    const last = lastName?.charAt(0).toUpperCase() || "";
    return first + last || "U";
  };

  const style = {
    "--sidebar-width": "280px",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar
          documents={documents}
          activeDocumentId={activeDocument?.id || null}
          onSelectDocument={handleSelectDocument}
          onClearHistory={handleClearHistory}
        />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 px-4 py-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              {activeDocument && (
                <span className="text-sm text-muted-foreground truncate max-w-[200px] hidden sm:inline">
                  {activeDocument.filename}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
                      <AvatarFallback>{getInitials(user?.firstName, user?.lastName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-xs text-muted-foreground" disabled>
                    <span className="capitalize">{user?.subscriptionTier || "free"}</span> plan
                  </DropdownMenuItem>
                  {(user?.subscriptionTier === "free" || !user?.subscriptionTier) && (
                    <DropdownMenuItem asChild>
                      <a href="/pricing" data-testid="link-upgrade">
                        <CreditCard className="mr-2 h-4 w-4" />
                        Upgrade Plan
                      </a>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <a href="/api/logout" data-testid="link-logout">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 overflow-hidden">
            <Switch>
              <Route path="/">
                <Home
                  activeDocument={activeDocument}
                  setActiveDocument={setActiveDocument}
                  onDocumentUploaded={handleDocumentUploaded}
                />
              </Route>
              <Route path="/billing/success">
                <BillingSuccess />
              </Route>
              <Route path="/pricing">
                <Pricing />
              </Route>
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/billing/success">
          <BillingSuccess />
        </Route>
        <Route>
          <LandingPage />
        </Route>
      </Switch>
    );
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
