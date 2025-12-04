import { useState, useCallback } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import type { Document, DocumentHistoryItem } from "@shared/schema";

function App() {
  const [documents, setDocuments] = useState<DocumentHistoryItem[]>([]);
  const [activeDocument, setActiveDocument] = useState<Document | null>(null);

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
      const response = await fetch(`/api/documents/${id}`);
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

  const style = {
    "--sidebar-width": "280px",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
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
                  <ThemeToggle />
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
                    <Route component={NotFound} />
                  </Switch>
                </main>
              </div>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
