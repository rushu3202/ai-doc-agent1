import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { createRequire } from "module";
import multer from "multer";
import mammoth from "mammoth";
import { storage } from "./storage";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");
import {
  summarizeDocument,
  rewriteText,
  extractKeyPoints,
  generateReport,
  answerQuestion,
} from "./openai";
import { processRequestSchema } from "@shared/schema";
import type { Document } from "@shared/schema";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Please upload PDF, DOCX, or TXT files."));
    }
  },
});

function getFileType(mimetype: string): "pdf" | "docx" | "txt" {
  switch (mimetype) {
    case "application/pdf":
      return "pdf";
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return "docx";
    default:
      return "txt";
  }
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

  return httpServer;
}
