import { FileText, History } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import { DocumentHistory } from "@/components/document-history";
import type { DocumentHistoryItem } from "@shared/schema";

interface AppSidebarProps {
  documents: DocumentHistoryItem[];
  activeDocumentId: string | null;
  onSelectDocument: (id: string) => void;
  onClearHistory: () => void;
}

export function AppSidebar({
  documents,
  activeDocumentId,
  onSelectDocument,
  onClearHistory,
}: AppSidebarProps) {
  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-4 py-3">
          <FileText className="h-5 w-5 text-primary" />
          <span className="font-semibold">Documents</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="flex-1">
          <SidebarGroupLabel className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Recent Documents
          </SidebarGroupLabel>
          <SidebarGroupContent className="flex-1">
            <DocumentHistory
              documents={documents}
              activeDocumentId={activeDocumentId}
              onSelectDocument={onSelectDocument}
              onClearHistory={onClearHistory}
            />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
