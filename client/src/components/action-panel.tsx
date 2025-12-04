import { useState } from "react";
import {
  FileText,
  Edit3,
  ListChecks,
  FileOutput,
  MessageSquare,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { SummarizeLength, RewriteTone, ProcessAction } from "@shared/schema";

interface ActionPanelProps {
  onAction: (action: ProcessAction, options?: { 
    length?: SummarizeLength; 
    tone?: RewriteTone; 
    question?: string;
    reportTitle?: string;
  }) => void;
  isProcessing: boolean;
  currentAction: ProcessAction | null;
  disabled: boolean;
  batchMode?: boolean;
}

const summarizeLengths: { value: SummarizeLength; label: string }[] = [
  { value: "short", label: "Short (1-2 paragraphs)" },
  { value: "medium", label: "Medium (3-4 paragraphs)" },
  { value: "long", label: "Long (detailed)" },
];

const rewriteTones: { value: RewriteTone; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "simple", label: "Simple English" },
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
];

export function ActionPanel({ onAction, isProcessing, currentAction, disabled, batchMode }: ActionPanelProps) {
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [reportTitle, setReportTitle] = useState("");

  const handleQuestionSubmit = () => {
    if (question.trim()) {
      onAction("answer_question", { question: question.trim() });
      setQuestion("");
      setQuestionDialogOpen(false);
    }
  };

  const handleReportSubmit = () => {
    onAction("generate_report", { reportTitle: reportTitle.trim() || "Document Report" });
    setReportTitle("");
    setReportDialogOpen(false);
  };

  const isActionProcessing = (action: ProcessAction) => isProcessing && currentAction === action;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              disabled={disabled || isProcessing}
              data-testid="button-summarize"
            >
              {isActionProcessing("summarize") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              Summarize
              <ChevronDown className="h-4 w-4 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {summarizeLengths.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onClick={() => onAction("summarize", { length: option.value })}
                data-testid={`menu-summarize-${option.value}`}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              disabled={disabled || isProcessing}
              data-testid="button-rewrite"
            >
              {isActionProcessing("rewrite") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Edit3 className="h-4 w-4" />
              )}
              Rewrite
              <ChevronDown className="h-4 w-4 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {rewriteTones.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onClick={() => onAction("rewrite", { tone: option.value })}
                data-testid={`menu-rewrite-${option.value}`}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="outline"
          onClick={() => onAction("extract_key_points")}
          disabled={disabled || isProcessing}
          data-testid="button-extract-key-points"
        >
          {isActionProcessing("extract_key_points") ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ListChecks className="h-4 w-4" />
          )}
          Extract Key Points
        </Button>

        <Button
          variant="outline"
          onClick={() => setReportDialogOpen(true)}
          disabled={disabled || isProcessing}
          data-testid="button-generate-report"
        >
          {isActionProcessing("generate_report") ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileOutput className="h-4 w-4" />
          )}
          Generate Report
        </Button>

        <Button
          variant="outline"
          onClick={() => setQuestionDialogOpen(true)}
          disabled={disabled || isProcessing}
          data-testid="button-ask-question"
        >
          {isActionProcessing("answer_question") ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageSquare className="h-4 w-4" />
          )}
          Ask Question
        </Button>
      </div>

      <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ask a Question About the Document</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="What would you like to know about this document?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleQuestionSubmit()}
              data-testid="input-question"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuestionDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleQuestionSubmit}
              disabled={!question.trim()}
              data-testid="button-submit-question"
            >
              Ask
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Enter report title (optional)"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleReportSubmit()}
              data-testid="input-report-title"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleReportSubmit}
              data-testid="button-submit-report"
            >
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
