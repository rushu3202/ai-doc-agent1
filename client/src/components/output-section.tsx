import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ExportDropdown } from "@/components/export-dropdown";
import type { ProcessAction } from "@shared/schema";

interface OutputSectionProps {
  action: ProcessAction;
  content: string;
  question?: string;
  filename?: string;
}

const sectionConfig: Record<ProcessAction, { title: string; icon: string }> = {
  summarize: { title: "Summary", icon: "summary" },
  rewrite: { title: "Rewritten Version", icon: "rewrite" },
  extract_key_points: { title: "Key Points", icon: "keypoints" },
  generate_report: { title: "Report Output", icon: "report" },
  answer_question: { title: "Answer", icon: "answer" },
};

export function OutputSection({ action, content, question, filename }: OutputSectionProps) {
  const [copied, setCopied] = useState(false);
  const config = sectionConfig[action];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const wordCount = content.split(/\s+/).filter(Boolean).length;

  return (
    <div className="border-t pt-8" data-testid={`output-section-${action}`}>
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-semibold">{config.title}</h2>
        <div className="flex items-center gap-2">
          <ExportDropdown 
            content={content}
            filename={filename}
            title={config.title}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            data-testid={`button-copy-${action}`}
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

      {action === "answer_question" && question && (
        <div className="mb-4 p-4 bg-muted/50 rounded-lg">
          <p className="text-sm text-muted-foreground mb-1">Question:</p>
          <p className="font-medium" data-testid="text-question">{question}</p>
        </div>
      )}

      <ScrollArea className="max-h-[500px]">
        <div
          className={cn(
            "prose prose-sm max-w-none dark:prose-invert leading-relaxed",
            action === "extract_key_points" && "prose-ul:list-disc prose-ul:pl-4"
          )}
          data-testid={`text-output-${action}`}
        >
          {action === "extract_key_points" ? (
            <ul className="space-y-2">
              {content.split("\n").filter(Boolean).map((point, index) => (
                <li key={index} className="py-1">
                  {point.replace(/^[-•*]\s*/, "")}
                </li>
              ))}
            </ul>
          ) : action === "generate_report" ? (
            <div className="whitespace-pre-wrap font-mono text-sm bg-muted/30 p-6 rounded-lg">
              {content}
            </div>
          ) : (
            <div className="whitespace-pre-wrap">{content}</div>
          )}
        </div>
      </ScrollArea>

      {action === "summarize" && (
        <p className="mt-4 text-sm text-muted-foreground">
          {wordCount} words
        </p>
      )}
    </div>
  );
}
