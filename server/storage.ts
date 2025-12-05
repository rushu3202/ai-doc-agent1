import { randomUUID } from "crypto";
import { eq, and, desc } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  documents,
  processResults,
  billingRecords,
  type User,
  type UpsertUser,
  type InsertDocument,
  type SelectDocument,
  type InsertProcessResult,
  type SelectProcessResult,
  type InsertBillingRecord,
} from "@shared/schema";
import type { Document, ProcessResult } from "@shared/schema";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserOperations(userId: string, count: number): Promise<void>;
  updateUserSubscription(userId: string, tier: string, stripeCustomerId?: string, stripeSubscriptionId?: string): Promise<void>;
  updateUserStripeInfo(userId: string, info: { stripeCustomerId?: string; stripeSubscriptionId?: string }): Promise<void>;
  getUserByStripeCustomerId(stripeCustomerId: string): Promise<User | undefined>;
  
  // Billing operations
  createBillingRecord(record: { userId: string; event: string; plan?: string; stripeEventId?: string }): Promise<void>;
  
  // Document operations
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentByUserId(id: string, userId: string): Promise<Document | undefined>;
  createDocument(doc: Omit<Document, "id">, userId?: string): Promise<Document>;
  getAllDocuments(): Promise<Document[]>;
  getDocumentsByUser(userId: string): Promise<Document[]>;
  deleteDocument(id: string): Promise<boolean>;
  deleteDocumentByUser(id: string, userId: string): Promise<boolean>;
  clearDocuments(): Promise<void>;
  
  // Process result operations
  createProcessResult(result: Omit<ProcessResult, "id">, userId?: string): Promise<ProcessResult>;
  getProcessResultsByDocument(documentId: string): Promise<ProcessResult[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserOperations(userId: string, count: number): Promise<void> {
    await db
      .update(users)
      .set({ operationsUsed: count, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async updateUserSubscription(
    userId: string,
    tier: string,
    stripeCustomerId?: string,
    stripeSubscriptionId?: string
  ): Promise<void> {
    const updateData: Partial<UpsertUser> = {
      subscriptionTier: tier,
      updatedAt: new Date(),
    };
    
    if (tier === "basic") {
      updateData.operationsLimit = 100;
    } else if (tier === "pro") {
      updateData.operationsLimit = 500;
    } else if (tier === "business") {
      updateData.operationsLimit = -1; // Unlimited
    }
    
    if (stripeCustomerId) {
      updateData.stripeCustomerId = stripeCustomerId;
    }
    if (stripeSubscriptionId) {
      updateData.stripeSubscriptionId = stripeSubscriptionId;
    }
    
    await db.update(users).set(updateData).where(eq(users.id, userId));
  }

  async updateUserStripeInfo(userId: string, info: { stripeCustomerId?: string; stripeSubscriptionId?: string }): Promise<void> {
    const updateData: Partial<UpsertUser> = {
      updatedAt: new Date(),
    };
    
    if (info.stripeCustomerId) {
      updateData.stripeCustomerId = info.stripeCustomerId;
    }
    if (info.stripeSubscriptionId) {
      updateData.stripeSubscriptionId = info.stripeSubscriptionId;
    }
    
    await db.update(users).set(updateData).where(eq(users.id, userId));
  }

  async getUserByStripeCustomerId(stripeCustomerId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.stripeCustomerId, stripeCustomerId));
    return user;
  }

  // Billing operations
  async createBillingRecord(record: { userId: string; event: string; plan?: string; stripeEventId?: string }): Promise<void> {
    await db.insert(billingRecords).values({
      userId: record.userId,
      event: record.event,
      plan: record.plan || null,
      stripeEventId: record.stripeEventId || null,
    });
  }

  // Document operations
  async getDocument(id: string): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    if (!doc) return undefined;
    return this.toDocument(doc);
  }

  async getDocumentByUserId(id: string, userId: string): Promise<Document | undefined> {
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)));
    if (!doc) return undefined;
    return this.toDocument(doc);
  }

  async createDocument(doc: Omit<Document, "id">, userId?: string): Promise<Document> {
    const id = randomUUID();
    const [created] = await db
      .insert(documents)
      .values({
        id,
        userId: userId || null,
        filename: doc.filename,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        content: doc.content,
        uploadedAt: new Date(doc.uploadedAt),
      })
      .returning();
    return this.toDocument(created);
  }

  async getAllDocuments(): Promise<Document[]> {
    const docs = await db
      .select()
      .from(documents)
      .orderBy(desc(documents.uploadedAt));
    return docs.map(this.toDocument);
  }

  async getDocumentsByUser(userId: string): Promise<Document[]> {
    const docs = await db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.uploadedAt));
    return docs.map(this.toDocument);
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id)).returning();
    return result.length > 0;
  }

  async deleteDocumentByUser(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(documents)
      .where(and(eq(documents.id, id), eq(documents.userId, userId)))
      .returning();
    return result.length > 0;
  }

  async clearDocuments(): Promise<void> {
    await db.delete(processResults);
    await db.delete(documents);
  }

  // Process result operations
  async createProcessResult(result: Omit<ProcessResult, "id">, userId?: string): Promise<ProcessResult> {
    const id = randomUUID();
    const [created] = await db
      .insert(processResults)
      .values({
        id,
        documentId: result.documentId,
        userId: userId || null,
        action: result.action,
        result: result.result,
        createdAt: new Date(result.createdAt),
      })
      .returning();
    return {
      id: created.id,
      documentId: created.documentId || "",
      action: created.action as any,
      result: created.result,
      createdAt: created.createdAt?.toISOString() || new Date().toISOString(),
    };
  }

  async getProcessResultsByDocument(documentId: string): Promise<ProcessResult[]> {
    const results = await db
      .select()
      .from(processResults)
      .where(eq(processResults.documentId, documentId))
      .orderBy(desc(processResults.createdAt));
    return results.map((r) => ({
      id: r.id,
      documentId: r.documentId || "",
      action: r.action as any,
      result: r.result,
      createdAt: r.createdAt?.toISOString() || new Date().toISOString(),
    }));
  }

  private toDocument(doc: SelectDocument): Document {
    return {
      id: doc.id,
      filename: doc.filename,
      fileType: doc.fileType as any,
      fileSize: doc.fileSize,
      content: doc.content,
      uploadedAt: doc.uploadedAt?.toISOString() || new Date().toISOString(),
      userId: doc.userId || undefined,
    };
  }
}

export const storage = new DatabaseStorage();
