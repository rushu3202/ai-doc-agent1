import { z } from "zod";
import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
} from "drizzle-orm/pg-core";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  subscriptionTier: varchar("subscription_tier").default("free"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  operationsUsed: integer("operations_used").default(0),
  operationsLimit: integer("operations_limit").default(20),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Documents table with user association
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  filename: varchar("filename").notNull(),
  fileType: varchar("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  content: text("content").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export type InsertDocument = typeof documents.$inferInsert;
export type SelectDocument = typeof documents.$inferSelect;

// Process results table
export const processResults = pgTable("process_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").references(() => documents.id),
  userId: varchar("user_id").references(() => users.id),
  action: varchar("action").notNull(),
  result: text("result").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InsertProcessResult = typeof processResults.$inferInsert;
export type SelectProcessResult = typeof processResults.$inferSelect;

// Zod schemas for API validation
export const documentSchema = z.object({
  id: z.string(),
  filename: z.string(),
  fileType: z.enum(["pdf", "docx", "txt", "xlsx", "pptx", "image"]),
  fileSize: z.number(),
  content: z.string(),
  uploadedAt: z.string(),
  userId: z.string().optional(),
});

export type Document = z.infer<typeof documentSchema>;

export const summarizeLengthSchema = z.enum(["short", "medium", "long"]);
export type SummarizeLength = z.infer<typeof summarizeLengthSchema>;

export const rewriteToneSchema = z.enum(["professional", "simple", "formal", "casual"]);
export type RewriteTone = z.infer<typeof rewriteToneSchema>;

export const processActionSchema = z.enum([
  "summarize",
  "rewrite",
  "extract_key_points",
  "generate_report",
  "answer_question"
]);
export type ProcessAction = z.infer<typeof processActionSchema>;

export const processRequestSchema = z.object({
  documentId: z.string(),
  action: processActionSchema,
  options: z.object({
    length: summarizeLengthSchema.optional(),
    tone: rewriteToneSchema.optional(),
    question: z.string().optional(),
    reportTitle: z.string().optional(),
  }).optional(),
});

export type ProcessRequest = z.infer<typeof processRequestSchema>;

export const processResultSchema = z.object({
  id: z.string(),
  documentId: z.string(),
  action: processActionSchema,
  result: z.string(),
  createdAt: z.string(),
});

export type ProcessResult = z.infer<typeof processResultSchema>;

export const uploadResponseSchema = z.object({
  document: documentSchema,
  message: z.string(),
});

export type UploadResponse = z.infer<typeof uploadResponseSchema>;

export interface DocumentHistoryItem {
  id: string;
  filename: string;
  fileType: "pdf" | "docx" | "txt" | "xlsx" | "pptx" | "image";
  uploadedAt: string;
}

// Batch processing schemas
export const batchProcessRequestSchema = z.object({
  documentIds: z.array(z.string()),
  action: processActionSchema,
  options: z.object({
    length: summarizeLengthSchema.optional(),
    tone: rewriteToneSchema.optional(),
    question: z.string().optional(),
    reportTitle: z.string().optional(),
  }).optional(),
});

export type BatchProcessRequest = z.infer<typeof batchProcessRequestSchema>;

export const batchProcessResultSchema = z.object({
  results: z.array(z.object({
    documentId: z.string(),
    filename: z.string(),
    result: z.string(),
  })),
  action: processActionSchema,
  processedAt: z.string(),
});

export type BatchProcessResult = z.infer<typeof batchProcessResultSchema>;

// Combined batch upload and process schema
export const combinedBatchRequestSchema = z.object({
  action: z.enum(["summarize", "extract_key_points"]),
  options: z.object({
    length: summarizeLengthSchema.optional(),
  }).optional(),
});

export type CombinedBatchRequest = z.infer<typeof combinedBatchRequestSchema>;

export interface CombinedBatchResultItem {
  documentId: string;
  filename: string;
  status: "pending" | "processing" | "done" | "error";
  content?: string;
  result?: string;
  error?: string;
}

export interface CombinedBatchResponse {
  results: CombinedBatchResultItem[];
  action: string;
  processedAt: string;
  totalFiles: number;
  successCount: number;
  errorCount: number;
}

// Document comparison schema
export const compareDocumentsRequestSchema = z.object({
  documentId1: z.string(),
  documentId2: z.string(),
  comparisonType: z.enum(["full", "summary", "key_differences"]).default("full"),
});

export type CompareDocumentsRequest = z.infer<typeof compareDocumentsRequestSchema>;

export const comparisonResultSchema = z.object({
  id: z.string(),
  documentId1: z.string(),
  documentId2: z.string(),
  filename1: z.string(),
  filename2: z.string(),
  comparisonType: z.string(),
  result: z.string(),
  createdAt: z.string(),
});

export type ComparisonResult = z.infer<typeof comparisonResultSchema>;

// Document templates schema
export const templateCategorySchema = z.enum([
  "hr",
  "business",
  "technical",
  "legal",
  "academic"
]);
export type TemplateCategory = z.infer<typeof templateCategorySchema>;

export const documentTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: templateCategorySchema,
  sections: z.array(z.string()),
  promptTemplate: z.string(),
  icon: z.string().optional(),
});

export type DocumentTemplate = z.infer<typeof documentTemplateSchema>;

export const templateProcessRequestSchema = z.object({
  documentId: z.string(),
  templateId: z.string(),
  customTitle: z.string().optional(),
});

export type TemplateProcessRequest = z.infer<typeof templateProcessRequestSchema>;

export const templateProcessResultSchema = z.object({
  id: z.string(),
  documentId: z.string(),
  templateId: z.string(),
  templateName: z.string(),
  result: z.string(),
  createdAt: z.string(),
});

export type TemplateProcessResult = z.infer<typeof templateProcessResultSchema>;

// Billing records table
export const billingRecords = pgTable("billing_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  event: varchar("event").notNull(),
  plan: varchar("plan"),
  stripeEventId: varchar("stripe_event_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type InsertBillingRecord = typeof billingRecords.$inferInsert;
export type SelectBillingRecord = typeof billingRecords.$inferSelect;

// Subscription plans
export const subscriptionPlans = {
  free: { name: "Free", price: 0, operationsLimit: 20 },
  basic: { name: "Basic", price: 900, operationsLimit: 100 },
  pro: { name: "Pro", price: 2900, operationsLimit: 500 },
  business: { name: "Business", price: 7900, operationsLimit: -1 },
} as const;

export type SubscriptionTier = keyof typeof subscriptionPlans;
