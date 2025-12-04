import { FileText, Clock, ChevronDown, ChevronRight, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ExportDropdown } from "@/components/export-dropdown";
import type { ProcessAction } from "@shared/schema";

interface BatchOutputSectionProps {
  action: ProcessAction;
  results: { documentId: string; filename: string; result: string }[];
  processedAt: string;
}

const actionLabels: Record<ProcessAction, string> = {
  summarize: "Summaries",
  rewrite: "Rewritten Documents",
  extract_key_points: "Key Points",
  generate_report: "Reports",
  answer_question: "Answers",
};

export function BatchOutputSection({ action, results, processedAt }: BatchOutputSectionProps) {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set([results[0]?.documentId]));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleExpand = (docId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) {
        next.delete(docId);
      } else {
        next.add(docId);
      }
      return next;
    });
  };

  const copyToClipboard = async (text: string, docId: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(docId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAll = async () => {
    const allContent = results
      .map((r) => `## ${r.filename}\n\n${r.result}`)
      .join("\n\n---\n\n");
    await navigator.clipboard.writeText(allContent);
    setCopiedId("all");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formattedTime = new Date(processedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card data-testid={`batch-output-${action}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <CardTitle className="text-lg">{actionLabels[action]}</CardTitle>
            <Badge variant="secondary">
              {results.length} document{results.length > 1 ? "s" : ""}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{formattedTime}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={copyAll}
              className="gap-2"
              data-testid="button-copy-all"
            >
              {copiedId === "all" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copy All
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {results.map((result) => {
          const isExpanded = expandedItems.has(result.documentId);
          
          return (
            <div
              key={result.documentId}
              className="border rounded-lg overflow-hidden"
            >
              <button
                onClick={() => toggleExpand(result.documentId)}
                className="w-full flex items-center justify-between gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                data-testid={`toggle-result-${result.documentId}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-medium truncate">{result.filename}</span>
                </div>
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
              </button>
              
              <div
                className={cn(
                  "overflow-hidden transition-all duration-200",
                  isExpanded ? "max-h-[2000px]" : "max-h-0"
                )}
              >
                <div className="p-4 pt-0 border-t bg-muted/20">
                  <div className="flex justify-end gap-2 mb-2">
                    <ExportDropdown
                      content={result.result}
                      filename={result.filename}
                      title={`${actionLabels[action]} - ${result.filename}`}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(result.result, result.documentId)}
                      className="gap-2"
                      data-testid={`button-copy-${result.documentId}`}
                    >
                      {copiedId === result.documentId ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy
                    </Button>
                  </div>
                  <div 
                    className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap"
                    data-testid={`text-result-${result.documentId}`}
                  >
                    {result.result}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
