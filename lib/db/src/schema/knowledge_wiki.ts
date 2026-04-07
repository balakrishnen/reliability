import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const knowledgeWikiPagesTable = pgTable("knowledge_wiki_pages", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id"),
  sourceDocId: integer("source_doc_id").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type KnowledgeWikiPage = typeof knowledgeWikiPagesTable.$inferSelect;
