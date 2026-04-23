import { pgTable, text, serial, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const toolArtifactsTable = pgTable("tool_artifacts", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  toolType: text("tool_type").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  config: jsonb("config").notNull().default({}),
  results: jsonb("results"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertToolArtifactSchema = createInsertSchema(toolArtifactsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertToolArtifact = z.infer<typeof insertToolArtifactSchema>;
export type ToolArtifact = typeof toolArtifactsTable.$inferSelect;
