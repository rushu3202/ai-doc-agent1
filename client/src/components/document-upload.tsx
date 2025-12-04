import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload, X, FileIcon, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DocumentUploadProps {
  onFileUpload: (file: File) => void;
  isUploading: boolean;
  acceptedFile: File | null;
  onClearFile: () => void;
}

const fileTypeIcons: Record<string, React.ReactNode> = {
  "application/pdf": <FileText className="h-5 w-5 text-red-500" />,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": (
    <FileIcon className="h-5 w-5 text-blue-500" />
  ),
  "text/plain": <File className="h-5 w-5 text-muted-foreground" />,
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function DocumentUpload({
  onFileUpload,
  isUploading,
  acceptedFile,
  onClearFile,
}: DocumentUploadProps) {
  const [dragError, setDragError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: any[]) => {
      setDragError(null);
      if (rejectedFiles.length > 0) {
        setDragError("Please upload a PDF, Word document (.docx), or text file (.txt)");
        return;
      }
      if (acceptedFiles.length > 0) {
        onFileUpload(acceptedFiles[0]);
      }
    },
    [onFileUpload]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    disabled: isUploading,
  });

  if (acceptedFile) {
    return (
      <div className="border-2 border-dashed border-border rounded-lg p-6 bg-card">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {fileTypeIcons[acceptedFile.type] || <File className="h-5 w-5 text-muted-foreground" />}
            <div className="min-w-0">
              <p className="font-medium truncate" data-testid="text-uploaded-filename">
                {acceptedFile.name}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatFileSize(acceptedFile.size)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClearFile}
            disabled={isUploading}
            data-testid="button-clear-file"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        {isUploading && (
          <div className="mt-4">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full animate-pulse w-2/3" />
            </div>
            <p className="text-sm text-muted-foreground mt-2">Processing document...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "relative border-2 border-dashed rounded-lg p-12 transition-all duration-200 cursor-pointer",
        "flex flex-col items-center justify-center text-center min-h-[240px]",
        isDragActive && !isDragReject && "border-primary bg-primary/5",
        isDragReject && "border-destructive bg-destructive/5",
        !isDragActive && "border-border hover:border-primary/50 hover:bg-muted/30"
      )}
      data-testid="dropzone-upload"
    >
      <input {...getInputProps()} data-testid="input-file-upload" />
      
      <div
        className={cn(
          "rounded-full p-4 mb-4 transition-colors",
          isDragActive ? "bg-primary/10" : "bg-muted"
        )}
      >
        <Upload
          className={cn(
            "h-8 w-8 transition-colors",
            isDragActive ? "text-primary" : "text-muted-foreground"
          )}
        />
      </div>

      {isDragActive ? (
        <p className="text-lg font-medium text-primary">Drop your file here</p>
      ) : (
        <>
          <p className="text-lg font-medium mb-1">
            Drop your document here or{" "}
            <span className="text-primary">browse</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Supports PDF, Word (.docx), and Text (.txt) files
          </p>
        </>
      )}

      {dragError && (
        <p className="mt-4 text-sm text-destructive">{dragError}</p>
      )}

      <div className="flex gap-6 mt-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="h-4 w-4 text-red-500" />
          <span>PDF</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileIcon className="h-4 w-4 text-blue-500" />
          <span>DOCX</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <File className="h-4 w-4" />
          <span>TXT</span>
        </div>
      </div>
    </div>
  );
}
