import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const knowledgeDocsTable = pgTable("knowledge_docs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  filename: text("filename").notNull(),
  fileType: text("file_type").notNull(),
  extractedText: text("extracted_text").notNull(),
  projectId: integer("project_id"),
  isActive: boolean("is_active").notNull().default(true),
  fileSizeBytes: integer("file_size_bytes").notNull().default(0),
  compilationStatus: text("compilation_status").notNull().default("pending"),
  wikiPageCount: integer("wiki_page_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertKnowledgeDocSchema = createInsertSchema(knowledgeDocsTable).omit({
  id: true,
  createdAt: true,
});

export type KnowledgeDoc = typeof knowledgeDocsTable.$inferSelect;
export type InsertKnowledgeDoc = z.infer<typeof insertKnowledgeDocSchema>;
export type KnowledgeDocSummary = Omit<KnowledgeDoc, "extractedText">;
