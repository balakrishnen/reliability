import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const lifeDataAnalysesTable = pgTable("life_data_analyses", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  distributionType: text("distribution_type").notNull().default("weibull"),
  estimationMethod: text("estimation_method").notNull().default("mle"),
  beta: real("beta"),
  eta: real("eta"),
  mu: real("mu"),
  sigma: real("sigma"),
  lambda: real("lambda"),
  mttf: real("mttf"),
  reliability90: real("reliability_90"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const lifeDataPointsTable = pgTable("life_data_points", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull().references(() => lifeDataAnalysesTable.id, { onDelete: "cascade" }),
  time: real("time").notNull(),
  suspended: boolean("suspended").notNull().default(false),
  quantity: integer("quantity").notNull().default(1),
});

export const insertLifeDataAnalysisSchema = createInsertSchema(lifeDataAnalysesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLifeDataAnalysis = z.infer<typeof insertLifeDataAnalysisSchema>;
export type LifeDataAnalysis = typeof lifeDataAnalysesTable.$inferSelect;

export const insertLifeDataPointSchema = createInsertSchema(lifeDataPointsTable).omit({ id: true });
export type InsertLifeDataPoint = z.infer<typeof insertLifeDataPointSchema>;
export type LifeDataPoint = typeof lifeDataPointsTable.$inferSelect;
