import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const fmeaStudiesTable = pgTable("fmea_studies", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  systemName: text("system_name").notNull(),
  revision: text("revision").notNull().default("A"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const fmeaFailureModesTable = pgTable("fmea_failure_modes", {
  id: serial("id").primaryKey(),
  studyId: integer("study_id").notNull().references(() => fmeaStudiesTable.id, { onDelete: "cascade" }),
  component: text("component").notNull(),
  function: text("function").notNull(),
  failureMode: text("failure_mode").notNull(),
  failureEffect: text("failure_effect").notNull(),
  failureCause: text("failure_cause").notNull(),
  severity: integer("severity").notNull(),
  occurrence: integer("occurrence").notNull(),
  detection: integer("detection").notNull(),
  rpn: integer("rpn").notNull(),
  currentControls: text("current_controls"),
  recommendedActions: text("recommended_actions"),
  responsibility: text("responsibility"),
  targetDate: text("target_date"),
  actionTaken: text("action_taken"),
  revisedSeverity: integer("revised_severity"),
  revisedOccurrence: integer("revised_occurrence"),
  revisedDetection: integer("revised_detection"),
  revisedRpn: integer("revised_rpn"),
});

export const insertFmeaStudySchema = createInsertSchema(fmeaStudiesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertFmeaStudy = z.infer<typeof insertFmeaStudySchema>;
export type FmeaStudy = typeof fmeaStudiesTable.$inferSelect;

export const insertFmeaFailureModeSchema = createInsertSchema(fmeaFailureModesTable).omit({ id: true });
export type InsertFmeaFailureMode = z.infer<typeof insertFmeaFailureModeSchema>;
export type FmeaFailureMode = typeof fmeaFailureModesTable.$inferSelect;
