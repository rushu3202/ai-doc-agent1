import { FileText, FileIcon, File, Clock } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { Document } from "@shared/schema";

interface DocumentViewerProps {
  document: Document;
}

const fileTypeConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  pdf: {
    icon: <FileText className="h-4 w-4" />,
    label: "PDF",
    color: "text-red-500",
  },
  docx: {
    icon: <FileIcon className="h-4 w-4" />,
    label: "Word",
    color: "text-blue-500",
  },
  txt: {
    icon: <File className="h-4 w-4" />,
    label: "Text",
    color: "text-muted-foreground",
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DocumentViewer({ document }: DocumentViewerProps) {
  const config = fileTypeConfig[document.fileType] || fileTypeConfig.txt;

  return (
    <div className="border rounded-lg bg-card overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b bg-muted/30">
        <div className="flex items-center gap-3 min-w-0">
          <span className={config.color}>{config.icon}</span>
          <div className="min-w-0">
            <h3 className="font-semibold truncate" data-testid="text-document-filename">
              {document.filename}
            </h3>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span>{formatFileSize(document.fileSize)}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDate(document.uploadedAt)}
              </span>
            </div>
          </div>
        </div>
        <Badge variant="secondary" className="shrink-0">
          {config.label}
        </Badge>
      </div>

      <ScrollArea className="h-[400px]">
        <div className="p-6">
          <div 
            className="prose prose-sm max-w-none dark:prose-invert leading-relaxed whitespace-pre-wrap"
            data-testid="text-document-content"
          >
            {document.content}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
