import { randomUUID } from "crypto";
import type { Document, ProcessResult } from "@shared/schema";

export interface IStorage {
  getDocument(id: string): Promise<Document | undefined>;
  createDocument(doc: Omit<Document, "id">): Promise<Document>;
  getAllDocuments(): Promise<Document[]>;
  deleteDocument(id: string): Promise<boolean>;
  clearDocuments(): Promise<void>;
  
  createProcessResult(result: Omit<ProcessResult, "id">): Promise<ProcessResult>;
  getProcessResultsByDocument(documentId: string): Promise<ProcessResult[]>;
}

export class MemStorage implements IStorage {
  private documents: Map<string, Document>;
  private processResults: Map<string, ProcessResult>;

  constructor() {
    this.documents = new Map();
    this.processResults = new Map();
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async createDocument(doc: Omit<Document, "id">): Promise<Document> {
    const id = randomUUID();
    const document: Document = { ...doc, id };
    this.documents.set(id, document);
    return document;
  }

  async getAllDocuments(): Promise<Document[]> {
    return Array.from(this.documents.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  async deleteDocument(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }

  async clearDocuments(): Promise<void> {
    this.documents.clear();
    this.processResults.clear();
  }

  async createProcessResult(result: Omit<ProcessResult, "id">): Promise<ProcessResult> {
    const id = randomUUID();
    const processResult: ProcessResult = { ...result, id };
    this.processResults.set(id, processResult);
    return processResult;
  }

  async getProcessResultsByDocument(documentId: string): Promise<ProcessResult[]> {
    return Array.from(this.processResults.values())
      .filter((r) => r.documentId === documentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export const storage = new MemStorage();
