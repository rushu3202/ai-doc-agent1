import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Clock } from "lucide-react";
import { ExportDropdown } from "./export-dropdown";
import type { TemplateProcessResult } from "@shared/schema";

interface TemplateOutputProps {
  result: TemplateProcessResult;
}

export function TemplateOutput({ result }: TemplateOutputProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const renderMarkdown = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, index) => {
      if (line.startsWith("## ")) {
        return (
          <h2 key={index} className="text-lg font-semibold mt-6 mb-3 first:mt-0">
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith("### ")) {
        return (
          <h3 key={index} className="text-base font-medium mt-4 mb-2">
            {line.slice(4)}
          </h3>
        );
      }
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={index} className="font-semibold mt-4 mb-2">
            {line.slice(2, -2)}
          </p>
        );
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        return (
          <li key={index} className="ml-4 text-sm leading-relaxed">
            {line.slice(2)}
          </li>
        );
      }
      if (/^\d+\.\s/.test(line)) {
        return (
          <li key={index} className="ml-4 text-sm leading-relaxed list-decimal">
            {line.replace(/^\d+\.\s/, "")}
          </li>
        );
      }
      if (line.trim() === "") {
        return <div key={index} className="h-2" />;
      }
      return (
        <p key={index} className="text-sm leading-relaxed text-muted-foreground mb-2">
          {line}
        </p>
      );
    });
  };

  return (
    <Card data-testid="card-template-output">
      <CardHeader className="pb-4 flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {result.templateName}
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              Template Report
            </Badge>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>{formatDate(result.createdAt)}</span>
          </div>
        </div>
        <ExportDropdown
          content={result.result}
          filename={`template-report-${result.templateId}`}
          title={result.templateName}
        />
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          <div className="prose prose-sm dark:prose-invert max-w-none pr-4">
            {renderMarkdown(result.result)}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
