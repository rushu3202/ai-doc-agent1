import { ArrowLeftRight, FileText, Copy, Check, Clock } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ExportDropdown } from "@/components/export-dropdown";
import type { ComparisonResult } from "@shared/schema";

interface ComparisonOutputProps {
  result: ComparisonResult;
}

const comparisonTypeLabels = {
  full: "Full Comparison",
  summary: "Quick Summary",
  key_differences: "Key Differences",
};

export function ComparisonOutput({ result }: ComparisonOutputProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedTime = new Date(result.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card data-testid="comparison-output">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <ArrowLeftRight className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Document Comparison</CardTitle>
            <Badge variant="secondary">
              {comparisonTypeLabels[result.comparisonType as keyof typeof comparisonTypeLabels] || result.comparisonType}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{formattedTime}</span>
            </div>
            <ExportDropdown
              content={result.result}
              filename={`comparison-${result.filename1}-${result.filename2}`}
              title="Document Comparison"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              data-testid="button-copy-comparison"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4 p-3 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="truncate text-sm font-medium">{result.filename1}</span>
          </div>
          <ArrowLeftRight className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="truncate text-sm font-medium">{result.filename2}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <ScrollArea className="max-h-[500px]">
          <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
            {result.result}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
