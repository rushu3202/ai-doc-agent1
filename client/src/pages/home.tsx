import { useState, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { DocumentUpload } from "@/components/document-upload";
import { DocumentViewer } from "@/components/document-viewer";
import { ActionPanel } from "@/components/action-panel";
import { OutputSection } from "@/components/output-section";
import { ProcessingSkeleton } from "@/components/processing-skeleton";
import { useToast } from "@/hooks/use-toast";
import type { 
  Document, 
  ProcessAction, 
  SummarizeLength, 
  RewriteTone,
  ProcessResult 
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

interface HomeProps {
  activeDocument: Document | null;
  setActiveDocument: (doc: Document | null) => void;
  onDocumentUploaded: (doc: Document) => void;
}

export default function Home({ activeDocument, setActiveDocument, onDocumentUploaded }: HomeProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [currentAction, setCurrentAction] = useState<ProcessAction | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  const handleFileUpload = useCallback((file: File) => {
    setSelectedFile(file);
    uploadMutation.mutate(file);
  }, []);

  const handleClearFile = useCallback(() => {
    setSelectedFile(null);
    setActiveDocument(null);
    setOutputs([]);
  }, [setActiveDocument]);

  const handleAction = useCallback((action: ProcessAction, options?: ProcessOptions) => {
    setCurrentAction(action);
    processMutation.mutate({ action, options });
  }, [processMutation]);

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="rounded-lg bg-primary/10 p-2">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold">AI Document Agent</h1>
          </div>
          <p className="text-muted-foreground">
            Upload a document and let AI help you summarize, rewrite, extract key points, or answer questions.
          </p>
        </div>

        <section className="mb-8">
          <DocumentUpload
            onFileUpload={handleFileUpload}
            isUploading={uploadMutation.isPending}
            acceptedFile={selectedFile}
            onClearFile={handleClearFile}
          />
        </section>

        {activeDocument && (
          <>
            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Document Preview</h2>
              <DocumentViewer document={activeDocument} />
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold mb-4">What would you like to do?</h2>
              <ActionPanel
                onAction={handleAction}
                isProcessing={processMutation.isPending}
                currentAction={currentAction}
                disabled={!activeDocument}
              />
            </section>

            {processMutation.isPending && currentAction && (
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
                  />
                ))}
              </section>
            )}
          </>
        )}

        {!activeDocument && !selectedFile && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              Upload a PDF, Word document, or text file to get started.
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
