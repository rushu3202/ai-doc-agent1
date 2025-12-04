import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { createRequire } from "module";
import multer from "multer";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import officeParser from "officeparser";
import Tesseract from "tesseract.js";
import { storage } from "./storage";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");
import {
  summarizeDocument,
  rewriteText,
  extractKeyPoints,
  generateReport,
  answerQuestion,
  compareDocuments,
  processWithTemplate,
} from "./openai";
import { processRequestSchema, batchProcessRequestSchema, compareDocumentsRequestSchema, templateProcessRequestSchema, combinedBatchRequestSchema } from "@shared/schema";
import type { CombinedBatchResultItem, CombinedBatchResponse } from "@shared/schema";
import { documentTemplates, getTemplateById, templateCategories } from "@shared/templates";
import type { Document, BatchProcessResult, ComparisonResult } from "@shared/schema";
import { randomUUID } from "crypto";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/gif",
      "image/webp",
      "image/bmp",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Please upload PDF, Word, Excel, PowerPoint, TXT, or image files."));
    }
  },
});

function getFileType(mimetype: string): "pdf" | "docx" | "txt" | "xlsx" | "pptx" | "image" {
  switch (mimetype) {
    case "application/pdf":
      return "pdf";
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return "docx";
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return "xlsx";
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return "pptx";
    case "image/png":
    case "image/jpeg":
    case "image/jpg":
    case "image/gif":
    case "image/webp":
    case "image/bmp":
      return "image";
    default:
      return "txt";
  }
}

async function extractTextFromExcel(buffer: Buffer): Promise<string> {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  let text = "";
  
  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];
    
    text += `--- Sheet: ${sheetName} ---\n`;
    for (const row of jsonData) {
      if (row && row.length > 0) {
        text += row.map(cell => String(cell ?? "")).join("\t") + "\n";
      }
    }
    text += "\n";
  }
  
  return text.trim();
}

async function extractTextFromPowerPoint(buffer: Buffer): Promise<string> {
  const result = await officeParser.parseOfficeAsync(buffer);
  return result || "";
}

async function extractTextFromImage(buffer: Buffer): Promise<string> {
  const worker = await Tesseract.createWorker("eng");
  const { data: { text } } = await worker.recognize(buffer);
  await worker.terminate();
  return text;
}

async function extractTextFromFile(
  buffer: Buffer,
  mimetype: string
): Promise<string> {
  switch (mimetype) {
    case "application/pdf": {
      const pdfData = await pdfParse(buffer);
      return pdfData.text;
    }
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
      return await extractTextFromExcel(buffer);
    }
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
      return await extractTextFromPowerPoint(buffer);
    }
    case "image/png":
    case "image/jpeg":
    case "image/jpg":
    case "image/gif":
    case "image/webp":
    case "image/bmp": {
      return await extractTextFromImage(buffer);
    }
    default:
      return buffer.toString("utf-8");
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Upload document
  app.post(
    "/api/documents/upload",
    upload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).send("No file uploaded");
        }

        const content = await extractTextFromFile(req.file.buffer, req.file.mimetype);

        if (!content || content.trim().length === 0) {
          return res.status(400).send("Could not extract text from the file. The file may be empty or corrupted.");
        }

        const document = await storage.createDocument({
          filename: req.file.originalname,
          fileType: getFileType(req.file.mimetype),
          fileSize: req.file.size,
          content: content.trim(),
          uploadedAt: new Date().toISOString(),
        });

        res.json({
          document,
          message: "Document uploaded and processed successfully.",
        });
      } catch (error) {
        console.error("Upload error:", error);
        res.status(500).send(
          error instanceof Error ? error.message : "Failed to upload document"
        );
      }
    }
  );

  // Get document by ID
  app.get("/api/documents/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id || typeof id !== "string") {
        return res.status(400).json({ error: "Invalid document ID" });
      }
      
      const document = await storage.getDocument(id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json(document);
    } catch (error) {
      console.error("Get document error:", error);
      res.status(500).json({ error: "Failed to retrieve document" });
    }
  });

  // Get all documents (history)
  app.get("/api/documents", async (req: Request, res: Response) => {
    try {
      const documents = await storage.getAllDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Get documents error:", error);
      res.status(500).send("Failed to retrieve documents");
    }
  });

  // Delete document
  app.delete("/api/documents/:id", async (req: Request, res: Response) => {
    try {
      const success = await storage.deleteDocument(req.params.id);
      if (!success) {
        return res.status(404).send("Document not found");
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Delete document error:", error);
      res.status(500).send("Failed to delete document");
    }
  });

  // Clear all documents
  app.delete("/api/documents", async (req: Request, res: Response) => {
    try {
      await storage.clearDocuments();
      res.json({ success: true });
    } catch (error) {
      console.error("Clear documents error:", error);
      res.status(500).send("Failed to clear documents");
    }
  });

  // Batch upload multiple documents
  app.post(
    "/api/documents/batch-upload",
    upload.array("files", 10),
    async (req: Request, res: Response) => {
      try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        const uploadedDocuments: Document[] = [];
        const errors: { filename: string; error: string }[] = [];

        for (const file of files) {
          try {
            const content = await extractTextFromFile(file.buffer, file.mimetype);

            if (!content || content.trim().length === 0) {
              errors.push({
                filename: file.originalname,
                error: "Could not extract text from the file",
              });
              continue;
            }

            const document = await storage.createDocument({
              filename: file.originalname,
              fileType: getFileType(file.mimetype),
              fileSize: file.size,
              content: content.trim(),
              uploadedAt: new Date().toISOString(),
            });

            uploadedDocuments.push(document);
          } catch (err) {
            errors.push({
              filename: file.originalname,
              error: err instanceof Error ? err.message : "Failed to process file",
            });
          }
        }

        res.json({
          documents: uploadedDocuments,
          errors,
          message: `Successfully uploaded ${uploadedDocuments.length} of ${files.length} documents.`,
        });
      } catch (error) {
        console.error("Batch upload error:", error);
        res.status(500).json({
          error: "Failed to upload documents",
          details: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  // Batch process multiple documents
  app.post("/api/documents/batch-process", async (req: Request, res: Response) => {
    try {
      const parseResult = batchProcessRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error: "Invalid request",
          details: parseResult.error.message,
        });
      }

      const { documentIds, action, options } = parseResult.data;

      if (documentIds.length === 0) {
        return res.status(400).json({ error: "No documents selected" });
      }

      const results: { documentId: string; filename: string; result: string }[] = [];
      const errors: { documentId: string; error: string }[] = [];

      for (const docId of documentIds) {
        const document = await storage.getDocument(docId);
        if (!document) {
          errors.push({ documentId: docId, error: "Document not found" });
          continue;
        }

        try {
          let result: string;

          switch (action) {
            case "summarize":
              result = await summarizeDocument(document.content, options?.length || "medium");
              break;
            case "rewrite":
              result = await rewriteText(document.content, options?.tone || "professional");
              break;
            case "extract_key_points":
              result = await extractKeyPoints(document.content);
              break;
            case "generate_report":
              result = await generateReport(
                document.content,
                options?.reportTitle || document.filename
              );
              break;
            case "answer_question":
              if (!options?.question) {
                errors.push({ documentId: docId, error: "Question is required" });
                continue;
              }
              result = await answerQuestion(document.content, options.question);
              break;
            default:
              errors.push({ documentId: docId, error: "Invalid action" });
              continue;
          }

          results.push({
            documentId: docId,
            filename: document.filename,
            result,
          });

          // Store the result
          await storage.createProcessResult({
            documentId: docId,
            action,
            result,
            createdAt: new Date().toISOString(),
          });
        } catch (aiError) {
          errors.push({
            documentId: docId,
            error: aiError instanceof Error ? aiError.message : "AI processing failed",
          });
        }
      }

      const batchResult: BatchProcessResult = {
        results,
        action,
        processedAt: new Date().toISOString(),
      };

      res.json({ ...batchResult, errors });
    } catch (error) {
      console.error("Batch process error:", error);
      res.status(500).json({
        error: "Failed to process documents",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Combined batch upload and process - uploads files and automatically processes them
  app.post(
    "/api/documents/batch",
    upload.array("files", 10),
    async (req: Request, res: Response) => {
      try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No files uploaded" });
        }

        // Parse the action from form data
        const action = req.body.action || "summarize";
        const optionsStr = req.body.options;
        let options: { length?: string } = {};
        if (optionsStr) {
          try {
            options = JSON.parse(optionsStr);
          } catch {
            options = {};
          }
        }

        const results: CombinedBatchResultItem[] = [];
        let successCount = 0;
        let errorCount = 0;

        for (const file of files) {
          const resultItem: CombinedBatchResultItem = {
            documentId: "",
            filename: file.originalname,
            status: "pending",
          };

          try {
            // Update status to processing
            resultItem.status = "processing";

            // Extract text from file
            const content = await extractTextFromFile(file.buffer, file.mimetype);

            if (!content || content.trim().length === 0) {
              resultItem.status = "error";
              resultItem.error = "Could not extract text from the file";
              errorCount++;
              results.push(resultItem);
              continue;
            }

            // Store the document
            const document = await storage.createDocument({
              filename: file.originalname,
              fileType: getFileType(file.mimetype),
              fileSize: file.size,
              content: content.trim(),
              uploadedAt: new Date().toISOString(),
            });

            resultItem.documentId = document.id;
            resultItem.content = content.trim().substring(0, 200) + (content.length > 200 ? "..." : "");

            // Run AI processing
            let aiResult: string;
            if (action === "summarize") {
              aiResult = await summarizeDocument(content, (options.length as any) || "medium");
            } else if (action === "extract_key_points") {
              aiResult = await extractKeyPoints(content);
            } else {
              aiResult = await summarizeDocument(content, "medium");
            }

            // Store the process result
            await storage.createProcessResult({
              documentId: document.id,
              action: action === "extract_key_points" ? "extract_key_points" : "summarize",
              result: aiResult,
              createdAt: new Date().toISOString(),
            });

            resultItem.result = aiResult;
            resultItem.status = "done";
            successCount++;
          } catch (err) {
            resultItem.status = "error";
            resultItem.error = err instanceof Error ? err.message : "Failed to process file";
            errorCount++;
          }

          results.push(resultItem);
        }

        const response: CombinedBatchResponse = {
          results,
          action,
          processedAt: new Date().toISOString(),
          totalFiles: files.length,
          successCount,
          errorCount,
        };

        res.json(response);
      } catch (error) {
        console.error("Combined batch error:", error);
        res.status(500).json({
          error: "Failed to process batch",
          details: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  // Process document
  app.post("/api/documents/process", async (req: Request, res: Response) => {
    try {
      const parseResult = processRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid request", 
          details: parseResult.error.message 
        });
      }

      const { documentId, action, options } = parseResult.data;

      const document = await storage.getDocument(documentId);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      let result: string;

      try {
        switch (action) {
          case "summarize":
            result = await summarizeDocument(document.content, options?.length || "medium");
            break;
          case "rewrite":
            result = await rewriteText(document.content, options?.tone || "professional");
            break;
          case "extract_key_points":
            result = await extractKeyPoints(document.content);
            break;
          case "generate_report":
            result = await generateReport(
              document.content,
              options?.reportTitle || "Document Report"
            );
            break;
          case "answer_question":
            if (!options?.question) {
              return res.status(400).json({ error: "Question is required for answer_question action" });
            }
            result = await answerQuestion(document.content, options.question);
            break;
          default:
            return res.status(400).json({ error: "Invalid action" });
        }
      } catch (aiError) {
        console.error("AI processing error:", aiError);
        return res.status(500).json({ 
          error: "AI processing failed", 
          details: aiError instanceof Error ? aiError.message : "Unknown AI error" 
        });
      }

      const processResult = await storage.createProcessResult({
        documentId,
        action,
        result,
        createdAt: new Date().toISOString(),
      });

      res.json(processResult);
    } catch (error) {
      console.error("Process error:", error);
      res.status(500).json({
        error: "Failed to process document",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Compare two documents
  app.post("/api/documents/compare", async (req: Request, res: Response) => {
    try {
      const parseResult = compareDocumentsRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error: "Invalid request",
          details: parseResult.error.message,
        });
      }

      const { documentId1, documentId2, comparisonType } = parseResult.data;

      if (documentId1 === documentId2) {
        return res.status(400).json({ error: "Cannot compare a document with itself" });
      }

      const [doc1, doc2] = await Promise.all([
        storage.getDocument(documentId1),
        storage.getDocument(documentId2),
      ]);

      if (!doc1) {
        return res.status(404).json({ error: `Document 1 not found: ${documentId1}` });
      }
      if (!doc2) {
        return res.status(404).json({ error: `Document 2 not found: ${documentId2}` });
      }

      const result = await compareDocuments(
        doc1.content,
        doc2.content,
        doc1.filename,
        doc2.filename,
        comparisonType
      );

      const comparisonResult: ComparisonResult = {
        id: randomUUID(),
        documentId1,
        documentId2,
        filename1: doc1.filename,
        filename2: doc2.filename,
        comparisonType,
        result,
        createdAt: new Date().toISOString(),
      };

      res.json(comparisonResult);
    } catch (error) {
      console.error("Comparison error:", error);
      res.status(500).json({
        error: "Failed to compare documents",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get all templates
  app.get("/api/templates", async (req: Request, res: Response) => {
    try {
      res.json({
        templates: documentTemplates,
        categories: templateCategories,
      });
    } catch (error) {
      console.error("Get templates error:", error);
      res.status(500).json({ error: "Failed to retrieve templates" });
    }
  });

  // Get templates by category
  app.get("/api/templates/category/:category", async (req: Request, res: Response) => {
    try {
      const { category } = req.params;
      const filtered = documentTemplates.filter(t => t.category === category);
      res.json(filtered);
    } catch (error) {
      console.error("Get templates by category error:", error);
      res.status(500).json({ error: "Failed to retrieve templates" });
    }
  });

  // Get single template by ID
  app.get("/api/templates/:id", async (req: Request, res: Response) => {
    try {
      const template = getTemplateById(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Get template error:", error);
      res.status(500).json({ error: "Failed to retrieve template" });
    }
  });

  // Process document with template
  app.post("/api/documents/template-process", async (req: Request, res: Response) => {
    try {
      const parseResult = templateProcessRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error: "Invalid request",
          details: parseResult.error.message,
        });
      }

      const { documentId, templateId, customTitle } = parseResult.data;

      const document = await storage.getDocument(documentId);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      const template = getTemplateById(templateId);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }

      const result = await processWithTemplate(
        document.content,
        template.name,
        template.promptTemplate,
        template.sections,
        customTitle
      );

      const processResult = {
        id: randomUUID(),
        documentId,
        templateId,
        templateName: template.name,
        result,
        createdAt: new Date().toISOString(),
      };

      res.json(processResult);
    } catch (error) {
      console.error("Template process error:", error);
      res.status(500).json({
        error: "Failed to process document with template",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Export as Markdown
  app.post("/api/export/markdown", async (req: Request, res: Response) => {
    try {
      const { content, filename, title } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      const markdown = `# ${title || filename || "AI Document Result"}\n\n${content}\n\n---\n*Exported on ${new Date().toLocaleDateString()}*\n`;

      res.setHeader("Content-Type", "text/markdown");
      res.setHeader("Content-Disposition", `attachment; filename="${filename || "export"}.md"`);
      res.send(markdown);
    } catch (error) {
      console.error("Markdown export error:", error);
      res.status(500).json({ error: "Failed to export as Markdown" });
    }
  });

  // Export as PDF
  app.post("/api/export/pdf", async (req: Request, res: Response) => {
    try {
      const { content, filename, title } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      const PDFDocument = (await import("pdfkit")).default;
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));

      await new Promise<void>((resolve, reject) => {
        doc.on("end", resolve);
        doc.on("error", reject);

        // Title
        doc.fontSize(20).font("Helvetica-Bold").text(title || filename || "AI Document Result", {
          align: "center",
        });
        doc.moveDown(2);

        // Content - split by paragraphs for better formatting
        doc.fontSize(11).font("Helvetica");
        const paragraphs = content.split(/\n\n+/);
        for (const paragraph of paragraphs) {
          if (paragraph.trim()) {
            doc.text(paragraph.trim(), {
              align: "left",
              lineGap: 4,
            });
            doc.moveDown();
          }
        }

        // Footer
        doc.moveDown(2);
        doc.fontSize(9).fillColor("#666666").text(`Exported on ${new Date().toLocaleDateString()}`, {
          align: "center",
        });

        doc.end();
      });

      const pdfBuffer = Buffer.concat(chunks);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename || "export"}.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("PDF export error:", error);
      res.status(500).json({ error: "Failed to export as PDF" });
    }
  });

  // Export as DOCX
  app.post("/api/export/docx", async (req: Request, res: Response) => {
    try {
      const { content, filename, title } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      // Create a simple DOCX using XML structure
      const paragraphs = content.split(/\n\n+/).filter((p: string) => p.trim());
      
      const docxContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>${escapeXml(title || filename || "AI Document Result")}</w:t></w:r></w:p>
${paragraphs.map((p: string) => `<w:p><w:r><w:t>${escapeXml(p.trim())}</w:t></w:r></w:p>`).join("\n")}
<w:p><w:r><w:t>Exported on ${new Date().toLocaleDateString()}</w:t></w:r></w:p>
</w:body>
</w:document>`;

      const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

      const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

      // Create a simple ZIP structure for DOCX
      const AdmZip = (await import("adm-zip")).default;
      const zip = new AdmZip();
      
      zip.addFile("[Content_Types].xml", Buffer.from(contentTypesXml, "utf8"));
      zip.addFile("_rels/.rels", Buffer.from(relsXml, "utf8"));
      zip.addFile("word/document.xml", Buffer.from(docxContent, "utf8"));

      const docxBuffer = zip.toBuffer();
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", `attachment; filename="${filename || "export"}.docx"`);
      res.send(docxBuffer);
    } catch (error) {
      console.error("DOCX export error:", error);
      res.status(500).json({ error: "Failed to export as DOCX" });
    }
  });

  return httpServer;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
