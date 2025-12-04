import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, FileText, Users, Briefcase, Code, Scale, GraduationCap, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Document, DocumentTemplate, TemplateProcessResult } from "@shared/schema";

interface TemplatesPanelProps {
  document: Document;
  onTemplateProcessComplete?: (result: TemplateProcessResult) => void;
}

const categoryIcons: Record<string, typeof Users> = {
  hr: Users,
  business: Briefcase,
  technical: Code,
  legal: Scale,
  academic: GraduationCap,
};

const categoryColors: Record<string, string> = {
  hr: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  business: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  technical: "bg-green-500/10 text-green-600 dark:text-green-400",
  legal: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  academic: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export function TemplatesPanel({ document, onTemplateProcessComplete }: TemplatesPanelProps) {
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const { data: templatesData, isLoading } = useQuery<{
    templates: DocumentTemplate[];
    categories: { id: string; name: string; icon: string }[];
  }>({
    queryKey: ["/api/templates"],
  });

  const processWithTemplateMutation = useMutation({
    mutationFn: async ({
      templateId,
      customTitle,
    }: {
      templateId: string;
      customTitle?: string;
    }) => {
      const response = await apiRequest("POST", "/api/documents/template-process", {
        documentId: document.id,
        templateId,
        customTitle: customTitle || undefined,
      });
      return response.json() as Promise<TemplateProcessResult>;
    },
    onSuccess: (result) => {
      toast({
        title: "Template processing complete",
        description: `Successfully generated ${selectedTemplate?.name} report.`,
      });
      onTemplateProcessComplete?.(result);
      setSelectedTemplate(null);
      setCustomTitle("");
    },
    onError: (error) => {
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "Failed to process document with template",
        variant: "destructive",
      });
    },
  });

  const handleApplyTemplate = () => {
    if (!selectedTemplate) return;
    processWithTemplateMutation.mutate({
      templateId: selectedTemplate.id,
      customTitle: customTitle.trim() || undefined,
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const templates = templatesData?.templates || [];
  const categories = templatesData?.categories || [];

  const filteredTemplates =
    activeCategory === "all"
      ? templates
      : templates.filter((t) => t.category === activeCategory);

  if (selectedTemplate) {
    return (
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedTemplate(null)}
              data-testid="button-back-to-templates"
            >
              Back
            </Button>
            <CardTitle className="text-lg">{selectedTemplate.name}</CardTitle>
          </div>
          <CardDescription>{selectedTemplate.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Report Sections</h4>
              <div className="flex flex-wrap gap-2">
                {selectedTemplate.sections.map((section, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {section}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-title">Custom Report Title (Optional)</Label>
              <Input
                id="custom-title"
                placeholder={`e.g., ${document.filename} - ${selectedTemplate.name}`}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                data-testid="input-custom-title"
              />
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                <FileText className="h-4 w-4" />
                <span>Applying to: {document.filename}</span>
              </div>
              <Button
                onClick={handleApplyTemplate}
                disabled={processWithTemplateMutation.isPending}
                className="w-full"
                data-testid="button-apply-template"
              >
                {processWithTemplateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>Generate {selectedTemplate.name}</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Document Templates
        </CardTitle>
        <CardDescription>
          Choose a template to generate structured reports from your document
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeCategory} onValueChange={setActiveCategory}>
          <TabsList className="mb-4 flex flex-wrap h-auto gap-1">
            <TabsTrigger value="all" data-testid="tab-category-all">
              All
            </TabsTrigger>
            {categories.map((cat) => {
              const Icon = categoryIcons[cat.id] || FileText;
              return (
                <TabsTrigger
                  key={cat.id}
                  value={cat.id}
                  data-testid={`tab-category-${cat.id}`}
                >
                  <Icon className="h-3.5 w-3.5 mr-1.5" />
                  {cat.name}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value={activeCategory} className="mt-0">
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-2">
                {filteredTemplates.map((template) => {
                  const Icon = categoryIcons[template.category] || FileText;
                  return (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplate(template)}
                      className="w-full text-left p-4 rounded-lg border hover-elevate transition-colors group"
                      data-testid={`button-template-${template.id}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{template.name}</span>
                            <Badge
                              variant="secondary"
                              className={`text-xs ${categoryColors[template.category]}`}
                            >
                              <Icon className="h-3 w-3 mr-1" />
                              {template.category}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {template.description}
                          </p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0 mt-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
