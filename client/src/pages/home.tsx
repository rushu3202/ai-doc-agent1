import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Layers, FileText } from "lucide-react";
import { DocumentUpload } from "@/components/document-upload";
import { DocumentViewer } from "@/components/document-viewer";
import { ActionPanel } from "@/components/action-panel";
import { OutputSection } from "@/components/output-section";
import { ProcessingSkeleton } from "@/components/processing-skeleton";
import { BatchOutputSection } from "@/components/batch-output-section";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { 
  Document, 
  ProcessAction, 
  SummarizeLength, 
  RewriteTone,
  ProcessResult,
  BatchProcessResult
} from "@shared/schema";

interface ProcessOptions {
  length?: SummarizeLength;
  tone?: RewriteTone;
  question?: string;
  reportTitle?: string;
}

interface OutputItem {
  action: ProcessAction;
  content: string;
  question?: string;
}

interface BatchOutputItem {
  action: ProcessAction;
  results: { documentId: string; filename: string; result: string }[];
  processedAt: string;
}

interface HomeProps {
  activeDocument: Document | null;
  setActiveDocument: (doc: Document | null) => void;
  onDocumentUploaded: (doc: Document) => void;
}

export default function Home({ activeDocument, setActiveDocument, onDocumentUploaded }: HomeProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedDocuments, setUploadedDocuments] = useState<Document[]>([]);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [batchOutputs, setBatchOutputs] = useState<BatchOutputItem[]>([]);
  const [currentAction, setCurrentAction] = useState<ProcessAction | null>(null);
  const [batchMode, setBatchMode] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Single file upload
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to upload document");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setActiveDocument(data.document);
      onDocumentUploaded(data.document);
      setOutputs([]);
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({
        title: "Document uploaded",
        description: data.message || "Your document is ready for processing.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setSelectedFile(null);
    },
  });

  // Batch file upload
  const batchUploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("files", file);
      });
      
      const response = await fetch("/api/documents/batch-upload", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to upload documents");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setUploadedDocuments(data.documents);
      data.documents.forEach((doc: Document) => onDocumentUploaded(doc));
      setBatchOutputs([]);
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      
      if (data.errors?.length > 0) {
        toast({
          title: "Some files failed",
          description: `${data.documents.length} uploaded, ${data.errors.length} failed.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Documents uploaded",
          description: data.message,
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Batch upload failed",
        description: error.message,
        variant: "destructive",
      });
      setSelectedFiles([]);
    },
  });

  // Single document processing
  const processMutation = useMutation({
    mutationFn: async ({ action, options }: { action: ProcessAction; options?: ProcessOptions }) => {
      if (!activeDocument) throw new Error("No document selected");
      
      const response = await fetch("/api/documents/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: activeDocument.id,
          action,
          options,
        }),
      });
      
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to process document");
      }
      
      return response.json() as Promise<ProcessResult>;
    },
    onSuccess: (data, variables) => {
      const newOutput: OutputItem = {
        action: variables.action,
        content: data.result,
        question: variables.options?.question,
      };
      
      setOutputs((prev) => [newOutput, ...prev]);
      setCurrentAction(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Processing failed",
        description: error.message,
        variant: "destructive",
      });
      setCurrentAction(null);
    },
  });

  // Batch document processing
  const batchProcessMutation = useMutation({
    mutationFn: async ({ action, options }: { action: ProcessAction; options?: ProcessOptions }) => {
      if (uploadedDocuments.length === 0) throw new Error("No documents selected");
      
      const response = await fetch("/api/documents/batch-process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentIds: uploadedDocuments.map(doc => doc.id),
          action,
          options,
        }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to process documents");
      }
      
      return response.json();
    },
    onSuccess: (data, variables) => {
      const newBatchOutput: BatchOutputItem = {
        action: variables.action,
        results: data.results,
        processedAt: data.processedAt,
      };
      
      setBatchOutputs((prev) => [newBatchOutput, ...prev]);
      setCurrentAction(null);

      if (data.errors?.length > 0) {
        toast({
          title: "Some documents failed",
          description: `${data.results.length} processed, ${data.errors.length} failed.`,
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Batch processing failed",
        description: error.message,
        variant: "destructive",
      });
      setCurrentAction(null);
    },
  });

  const handleFileUpload = useCallback((file: File) => {
    setSelectedFile(file);
    uploadMutation.mutate(file);
  }, []);

  const handleBatchUpload = useCallback((files: File[]) => {
    setSelectedFiles(files);
    batchUploadMutation.mutate(files);
  }, []);

  const handleClearFile = useCallback(() => {
    setSelectedFile(null);
    setActiveDocument(null);
    setOutputs([]);
  }, [setActiveDocument]);

  const handleClearFiles = useCallback(() => {
    setSelectedFiles([]);
    setUploadedDocuments([]);
    setBatchOutputs([]);
  }, []);

  const handleAction = useCallback((action: ProcessAction, options?: ProcessOptions) => {
    setCurrentAction(action);
    if (batchMode) {
      batchProcessMutation.mutate({ action, options });
    } else {
      processMutation.mutate({ action, options });
    }
  }, [batchMode, processMutation, batchProcessMutation]);

  const toggleMode = useCallback(() => {
    setBatchMode((prev) => !prev);
    // Clear state when switching modes
    setSelectedFile(null);
    setSelectedFiles([]);
    setActiveDocument(null);
    setUploadedDocuments([]);
    setOutputs([]);
    setBatchOutputs([]);
  }, [setActiveDocument]);

  const isProcessing = batchMode ? batchProcessMutation.isPending : processMutation.isPending;
  const isUploading = batchMode ? batchUploadMutation.isPending : uploadMutation.isPending;
  const hasContent = batchMode ? uploadedDocuments.length > 0 : !!activeDocument;

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold">AI Document Agent</h1>
            </div>
            
            <div className="flex items-center gap-2 p-1 bg-muted rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => !batchMode || toggleMode()}
                className={cn(
                  "gap-2",
                  !batchMode && "bg-background shadow-sm"
                )}
                data-testid="button-single-mode"
              >
                <FileText className="h-4 w-4" />
                Single
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => batchMode || toggleMode()}
                className={cn(
                  "gap-2",
                  batchMode && "bg-background shadow-sm"
                )}
                data-testid="button-batch-mode"
              >
                <Layers className="h-4 w-4" />
                Batch
              </Button>
            </div>
          </div>
          <p className="text-muted-foreground mt-2">
            {batchMode 
              ? "Upload multiple documents and process them all at once with AI."
              : "Upload a document and let AI help you summarize, rewrite, extract key points, or answer questions."
            }
          </p>
        </div>

        <section className="mb-8">
          <DocumentUpload
            onFileUpload={handleFileUpload}
            onBatchUpload={handleBatchUpload}
            isUploading={isUploading}
            acceptedFile={selectedFile}
            acceptedFiles={selectedFiles}
            onClearFile={handleClearFile}
            onClearFiles={handleClearFiles}
            batchMode={batchMode}
          />
        </section>

        {/* Single mode with document */}
        {!batchMode && activeDocument && (
          <>
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Document Preview</h2>
              <DocumentViewer document={activeDocument} />
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">What would you like to do?</h2>
              <ActionPanel
                onAction={handleAction}
                isProcessing={isProcessing}
                currentAction={currentAction}
                disabled={!activeDocument}
              />
            </section>

            {isProcessing && currentAction && (
              <ProcessingSkeleton action={currentAction} />
            )}

            {outputs.length > 0 && (
              <section className="space-y-8">
                {outputs.map((output, index) => (
                  <OutputSection
                    key={`${output.action}-${index}`}
                    action={output.action}
                    content={output.content}
                    question={output.question}
                    filename={activeDocument?.filename}
                  />
                ))}
              </section>
            )}
          </>
        )}

        {/* Batch mode with documents */}
        {batchMode && uploadedDocuments.length > 0 && (
          <>
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">
                {uploadedDocuments.length} Document{uploadedDocuments.length > 1 ? "s" : ""} Ready
              </h2>
              <div className="p-4 bg-muted/30 rounded-lg">
                <div className="flex flex-wrap gap-2">
                  {uploadedDocuments.map((doc) => (
                    <div 
                      key={doc.id}
                      className="flex items-center gap-2 px-3 py-1.5 bg-background rounded-md border text-sm"
                    >
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="truncate max-w-[150px]">{doc.filename}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Process All Documents</h2>
              <ActionPanel
                onAction={handleAction}
                isProcessing={isProcessing}
                currentAction={currentAction}
                disabled={uploadedDocuments.length === 0}
                batchMode
              />
            </section>

            {isProcessing && currentAction && (
              <ProcessingSkeleton action={currentAction} batchCount={uploadedDocuments.length} />
            )}

            {batchOutputs.length > 0 && (
              <section className="space-y-8">
                {batchOutputs.map((output, index) => (
                  <BatchOutputSection
                    key={`${output.action}-${index}`}
                    action={output.action}
                    results={output.results}
                    processedAt={output.processedAt}
                  />
                ))}
              </section>
            )}
          </>
        )}

        {/* Empty state */}
        {!hasContent && !selectedFile && selectedFiles.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              {batchMode 
                ? "Upload multiple PDF, Word, or text files to get started."
                : "Upload a PDF, Word document, or text file to get started."
              }
            </p>
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
              <div className="p-4 rounded-lg bg-muted/30">
                <p className="font-medium text-sm">Summarize</p>
                <p className="text-xs text-muted-foreground mt-1">Get quick summaries</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/30">
                <p className="font-medium text-sm">Rewrite</p>
                <p className="text-xs text-muted-foreground mt-1">Change tone & style</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/30">
                <p className="font-medium text-sm">Extract</p>
                <p className="text-xs text-muted-foreground mt-1">Key points list</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/30">
                <p className="font-medium text-sm">Ask</p>
                <p className="text-xs text-muted-foreground mt-1">Q&A about docs</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
