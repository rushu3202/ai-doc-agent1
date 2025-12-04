import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload, X, FileIcon, File, CheckCircle2, FileSpreadsheet, Presentation, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface DocumentUploadProps {
  onFileUpload: (file: File) => void;
  onBatchUpload?: (files: File[]) => void;
  isUploading: boolean;
  acceptedFile: File | null;
  acceptedFiles?: File[];
  onClearFile: () => void;
  onClearFiles?: () => void;
  batchMode?: boolean;
}

const fileTypeIcons: Record<string, React.ReactNode> = {
  "application/pdf": <FileText className="h-5 w-5 text-red-500" />,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": (
    <FileIcon className="h-5 w-5 text-blue-500" />
  ),
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": (
    <FileSpreadsheet className="h-5 w-5 text-green-500" />
  ),
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": (
    <Presentation className="h-5 w-5 text-orange-500" />
  ),
  "text/plain": <File className="h-5 w-5 text-muted-foreground" />,
  "image/png": <Image className="h-5 w-5 text-purple-500" />,
  "image/jpeg": <Image className="h-5 w-5 text-purple-500" />,
  "image/jpg": <Image className="h-5 w-5 text-purple-500" />,
  "image/gif": <Image className="h-5 w-5 text-purple-500" />,
  "image/webp": <Image className="h-5 w-5 text-purple-500" />,
  "image/bmp": <Image className="h-5 w-5 text-purple-500" />,
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function DocumentUpload({
  onFileUpload,
  onBatchUpload,
  isUploading,
  acceptedFile,
  acceptedFiles = [],
  onClearFile,
  onClearFiles,
  batchMode = false,
}: DocumentUploadProps) {
  const [dragError, setDragError] = useState<string | null>(null);

  const onDrop = useCallback(
    (droppedFiles: File[], rejectedFiles: any[]) => {
      setDragError(null);
      if (rejectedFiles.length > 0) {
        setDragError("Please upload PDF, Word, Excel, PowerPoint, text files, or images");
        return;
      }
      if (droppedFiles.length > 0) {
        if (batchMode && onBatchUpload) {
          onBatchUpload(droppedFiles);
        } else {
          onFileUpload(droppedFiles[0]);
        }
      }
    },
    [onFileUpload, onBatchUpload, batchMode]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
      "text/plain": [".txt"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/gif": [".gif"],
      "image/webp": [".webp"],
      "image/bmp": [".bmp"],
    },
    maxFiles: batchMode ? 10 : 1,
    multiple: batchMode,
    disabled: isUploading,
  });

  // Batch mode with multiple files
  if (batchMode && acceptedFiles.length > 0) {
    return (
      <div className="border-2 border-dashed border-border rounded-lg p-6 bg-card">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="font-medium">
              {acceptedFiles.length} file{acceptedFiles.length > 1 ? "s" : ""} ready
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFiles}
            disabled={isUploading}
            data-testid="button-clear-all-files"
          >
            Clear all
          </Button>
        </div>
        
        <div className="space-y-2 max-h-[200px] overflow-auto">
          {acceptedFiles.map((file, index) => (
            <div 
              key={`${file.name}-${index}`}
              className="flex items-center gap-3 p-2 rounded-md bg-muted/30"
            >
              {fileTypeIcons[file.type] || <File className="h-4 w-4 text-muted-foreground" />}
              <span className="flex-1 truncate text-sm">{file.name}</span>
              <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
            </div>
          ))}
        </div>

        {isUploading && (
          <div className="mt-4">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full animate-pulse w-2/3" />
            </div>
            <p className="text-sm text-muted-foreground mt-2">Processing documents...</p>
          </div>
        )}
      </div>
    );
  }

  // Single file mode with file selected
  if (!batchMode && acceptedFile) {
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
      <input {...getInputProps()} multiple={batchMode} data-testid="input-file-upload" />
      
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
        <p className="text-lg font-medium text-primary">
          Drop your file{batchMode ? "s" : ""} here
        </p>
      ) : (
        <>
          <p className="text-lg font-medium mb-1">
            Drop your document{batchMode ? "s" : ""} here or{" "}
            <span className="text-primary">browse</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Supports PDF, Word, Excel, PowerPoint, Text, and Images (OCR)
          </p>
          {batchMode && (
            <Badge variant="secondary" className="mt-2">
              Up to 10 files at once
            </Badge>
          )}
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
