import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface ProcessingSkeletonProps {
  action: string;
  batchCount?: number;
}

const actionMessages: Record<string, string> = {
  summarize: "Generating summary...",
  rewrite: "Rewriting document...",
  extract_key_points: "Extracting key points...",
  generate_report: "Generating report...",
  answer_question: "Finding answer...",
  upload: "Processing document...",
};

const batchActionMessages: Record<string, string> = {
  summarize: "Generating summaries...",
  rewrite: "Rewriting documents...",
  extract_key_points: "Extracting key points...",
  generate_report: "Generating reports...",
  answer_question: "Finding answers...",
  upload: "Processing documents...",
};

export function ProcessingSkeleton({ action, batchCount }: ProcessingSkeletonProps) {
  const isBatch = batchCount && batchCount > 1;
  const messages = isBatch ? batchActionMessages : actionMessages;
  
  return (
    <div className="border-t pt-8" data-testid={`skeleton-${action}`}>
      <div className="flex items-center gap-3 mb-6">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span className="text-lg font-medium">
          {messages[action] || "Processing..."}
          {isBatch && (
            <span className="text-muted-foreground ml-2">
              ({batchCount} documents)
            </span>
          )}
        </span>
      </div>
      
      <div className="space-y-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-9/12" />
        <Skeleton className="h-4 w-10/12" />
      </div>
    </div>
  );
}
