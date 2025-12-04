import { useState } from "react";
import { Download, FileText, FileIcon, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface ExportDropdownProps {
  content: string;
  filename?: string;
  title?: string;
  disabled?: boolean;
}

export function ExportDropdown({ content, filename, title, disabled }: ExportDropdownProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: "pdf" | "docx" | "markdown") => {
    if (!content) return;

    setIsExporting(true);
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content,
          filename: filename?.replace(/\.[^/.]+$/, "") || "export",
          title,
        }),
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const extension = format === "markdown" ? "md" : format;
      const downloadFilename = `${filename?.replace(/\.[^/.]+$/, "") || "export"}.${extension}`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export successful",
        description: `Downloaded as ${downloadFilename}`,
      });
    } catch (error) {
      toast({
        title: "Export failed",
        description: "Failed to export the document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          disabled={disabled || isExporting || !content}
          data-testid="button-export-dropdown"
        >
          <Download className="h-4 w-4 mr-2" />
          {isExporting ? "Exporting..." : "Export"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem 
          onClick={() => handleExport("pdf")}
          data-testid="menu-export-pdf"
        >
          <FileText className="h-4 w-4 mr-2" />
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => handleExport("docx")}
          data-testid="menu-export-docx"
        >
          <FileIcon className="h-4 w-4 mr-2" />
          Export as Word (.docx)
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => handleExport("markdown")}
          data-testid="menu-export-markdown"
        >
          <FileDown className="h-4 w-4 mr-2" />
          Export as Markdown
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
