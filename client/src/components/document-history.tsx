import { FileText, FileIcon, File, Trash2, Clock, FileSpreadsheet, Presentation, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DocumentHistoryItem } from "@shared/schema";

interface DocumentHistoryProps {
  documents: DocumentHistoryItem[];
  activeDocumentId: string | null;
  onSelectDocument: (id: string) => void;
  onClearHistory: () => void;
}

const fileTypeIcons: Record<string, React.ReactNode> = {
  pdf: <FileText className="h-4 w-4 text-red-500" />,
  docx: <FileIcon className="h-4 w-4 text-blue-500" />,
  xlsx: <FileSpreadsheet className="h-4 w-4 text-green-500" />,
  pptx: <Presentation className="h-4 w-4 text-orange-500" />,
  txt: <File className="h-4 w-4 text-muted-foreground" />,
  image: <Image className="h-4 w-4 text-purple-500" />,
};

const fileTypeLabels: Record<string, string> = {
  pdf: "PDF",
  docx: "Word",
  xlsx: "Excel",
  pptx: "PowerPoint",
  txt: "Text",
  image: "Image",
};

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function DocumentHistory({
  documents,
  activeDocumentId,
  onSelectDocument,
  onClearHistory,
}: DocumentHistoryProps) {
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <FileText className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">No documents yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Upload a document to get started
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {documents.map((doc) => (
            <button
              key={doc.id}
              onClick={() => onSelectDocument(doc.id)}
              className={cn(
                "w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors",
                "hover-elevate active-elevate-2",
                activeDocumentId === doc.id && "bg-sidebar-accent"
              )}
              data-testid={`button-history-item-${doc.id}`}
            >
              <span className="shrink-0 mt-0.5">
                {fileTypeIcons[doc.fileType]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm truncate" title={doc.filename}>
                  {doc.filename}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {fileTypeLabels[doc.fileType]}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {formatTimeAgo(doc.uploadedAt)}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
      
      <div className="p-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground"
          onClick={onClearHistory}
          data-testid="button-clear-history"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear History
        </Button>
      </div>
    </div>
  );
}
