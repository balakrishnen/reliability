import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const snAnalysesTable = pgTable("sn_analyses", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  material: text("material"),
  method: text("method").notNull().default("maxlike_full"),
  k: real("k"),
  nd: real("nd"),
  sd: real("sd"),
  ts: real("ts"),
  tn: real("tn"),
  cycleLimit: real("cycle_limit").default(1e7),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const snDataPointsTable = pgTable("sn_data_points", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull().references(() => snAnalysesTable.id, { onDelete: "cascade" }),
  load: real("load").notNull(),
  cycles: real("cycles").notNull(),
  runout: boolean("runout").notNull().default(false),
});

export const insertSnAnalysisSchema = createInsertSchema(snAnalysesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSnAnalysis = z.infer<typeof insertSnAnalysisSchema>;
export type SnAnalysis = typeof snAnalysesTable.$inferSelect;

export const insertSnDataPointSchema = createInsertSchema(snDataPointsTable).omit({ id: true });
export type InsertSnDataPoint = z.infer<typeof insertSnDataPointSchema>;
export type SnDataPoint = typeof snDataPointsTable.$inferSelect;
