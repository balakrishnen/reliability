import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const fracasReportsTable = pgTable("fracas_reports", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  reportNumber: text("report_number").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  failureDate: text("failure_date").notNull(),
  system: text("system").notNull(),
  subsystem: text("subsystem"),
  component: text("component"),
  failureMode: text("failure_mode"),
  rootCause: text("root_cause"),
  correctiveAction: text("corrective_action"),
  status: text("status").notNull().default("open"),
  severity: text("severity").notNull().default("major"),
  assignedTo: text("assigned_to"),
  closedDate: text("closed_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertFracasReportSchema = createInsertSchema(fracasReportsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertFracasReport = z.infer<typeof insertFracasReportSchema>;
export type FracasReport = typeof fracasReportsTable.$inferSelect;
