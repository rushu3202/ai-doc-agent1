import { useState } from "react";
import { ArrowLeftRight, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Document, ComparisonResult } from "@shared/schema";

interface ComparePanelProps {
  documents: Document[];
  onCompareComplete: (result: ComparisonResult) => void;
}

const comparisonTypes = [
  { value: "full", label: "Full Comparison", description: "Comprehensive analysis including similarities, differences, and unique elements" },
  { value: "summary", label: "Quick Summary", description: "Brief overview of main similarities and differences" },
  { value: "key_differences", label: "Key Differences Only", description: "Focus on what differs between the documents" },
] as const;

export function ComparePanel({ documents, onCompareComplete }: ComparePanelProps) {
  const { toast } = useToast();
  const [document1Id, setDocument1Id] = useState<string>("");
  const [document2Id, setDocument2Id] = useState<string>("");
  const [comparisonType, setComparisonType] = useState<"full" | "summary" | "key_differences">("full");
  const [isComparing, setIsComparing] = useState(false);

  const canCompare = document1Id && document2Id && document1Id !== document2Id && !isComparing;

  const handleCompare = async () => {
    if (!canCompare) return;

    setIsComparing(true);
    try {
      const response = await apiRequest("POST", "/api/documents/compare", {
        documentId1: document1Id,
        documentId2: document2Id,
        comparisonType,
      });

      const result: ComparisonResult = await response.json();
      onCompareComplete(result);
      toast({
        title: "Comparison complete",
        description: "The documents have been analyzed successfully.",
      });
    } catch (error) {
      toast({
        title: "Comparison failed",
        description: error instanceof Error ? error.message : "Failed to compare documents",
        variant: "destructive",
      });
    } finally {
      setIsComparing(false);
    }
  };

  if (documents.length < 2) {
    return (
      <Card className="bg-muted/30">
        <CardContent className="py-8 text-center">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Upload at least two documents to compare them.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <ArrowLeftRight className="h-5 w-5" />
          Compare Documents
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>First Document</Label>
            <Select value={document1Id} onValueChange={setDocument1Id}>
              <SelectTrigger data-testid="select-compare-doc1">
                <SelectValue placeholder="Select first document" />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem
                    key={doc.id}
                    value={doc.id}
                    disabled={doc.id === document2Id}
                    data-testid={`option-doc1-${doc.id}`}
                  >
                    {doc.filename}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Second Document</Label>
            <Select value={document2Id} onValueChange={setDocument2Id}>
              <SelectTrigger data-testid="select-compare-doc2">
                <SelectValue placeholder="Select second document" />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem
                    key={doc.id}
                    value={doc.id}
                    disabled={doc.id === document1Id}
                    data-testid={`option-doc2-${doc.id}`}
                  >
                    {doc.filename}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          <Label>Comparison Type</Label>
          <RadioGroup
            value={comparisonType}
            onValueChange={(value) => setComparisonType(value as typeof comparisonType)}
            className="space-y-2"
          >
            {comparisonTypes.map((type) => (
              <div
                key={type.value}
                className="flex items-start gap-3 p-3 rounded-lg border hover:bg-muted/30 transition-colors"
              >
                <RadioGroupItem 
                  value={type.value} 
                  id={type.value}
                  data-testid={`radio-compare-${type.value}`}
                />
                <div className="flex-1">
                  <Label htmlFor={type.value} className="cursor-pointer font-medium">
                    {type.label}
                  </Label>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {type.description}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>
        </div>

        <Button
          onClick={handleCompare}
          disabled={!canCompare}
          className="w-full"
          data-testid="button-compare-documents"
        >
          {isComparing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Comparing Documents...
            </>
          ) : (
            <>
              <ArrowLeftRight className="h-4 w-4 mr-2" />
              Compare Documents
            </>
          )}
        </Button>

        {document1Id === document2Id && document1Id && (
          <p className="text-sm text-destructive text-center">
            Please select two different documents to compare.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
