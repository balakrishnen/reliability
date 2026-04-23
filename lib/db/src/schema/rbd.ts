import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const rbdDiagramsTable = pgTable("rbd_diagrams", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  systemReliability: real("system_reliability"),
  systemMttf: real("system_mttf"),
  systemAvailability: real("system_availability"),
  systemMtbf: real("system_mtbf"),
  systemMttr: real("system_mttr"),
  steadyStateAvailability: real("steady_state_availability"),
  monteCarloRuns: integer("monte_carlo_runs"),
  confidenceLevel: real("confidence_level").default(0.95),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const rbdBlocksTable = pgTable("rbd_blocks", {
  id: serial("id").primaryKey(),
  diagramId: integer("diagram_id").notNull().references(() => rbdDiagramsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  blockType: text("block_type").notNull().default("component"),
  reliability: real("reliability").notNull().default(0.9),
  failureRate: real("failure_rate"),
  mttf: real("mttf"),
  // Failure distribution (Weibull/Exponential). For exponential, use beta=1 with eta=mttf
  failureDistribution: text("failure_distribution").default("exponential"),
  weibullBeta: real("weibull_beta"),
  weibullEta: real("weibull_eta"),
  // Repair distribution — presence of mttr makes the block repairable
  mttr: real("mttr"),
  repairDistribution: text("repair_distribution").default("exponential"),
  repairBeta: real("repair_beta"),
  repairEta: real("repair_eta"),
  // Redundancy and k-out-of-n
  redundancyType: text("redundancy_type").default("none"),
  kValue: integer("k_value"),
  nValue: integer("n_value"),
  // Standby configuration: hot | cold | warm (only meaningful inside k-out-of-n)
  standbyType: text("standby_type"),
  standbyFailureRate: real("standby_failure_rate"),
  switchDelay: real("switch_delay").default(0),
  switchFailureProb: real("switch_failure_prob").default(0),
  positionX: real("position_x").notNull().default(0),
  positionY: real("position_y").notNull().default(0),
});

export const rbdConnectionsTable = pgTable("rbd_connections", {
  id: serial("id").primaryKey(),
  diagramId: integer("diagram_id").notNull().references(() => rbdDiagramsTable.id, { onDelete: "cascade" }),
  fromBlockId: integer("from_block_id").notNull().references(() => rbdBlocksTable.id, { onDelete: "cascade" }),
  toBlockId: integer("to_block_id").notNull().references(() => rbdBlocksTable.id, { onDelete: "cascade" }),
});

export const insertRbdDiagramSchema = createInsertSchema(rbdDiagramsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRbdDiagram = z.infer<typeof insertRbdDiagramSchema>;
export type RbdDiagram = typeof rbdDiagramsTable.$inferSelect;

export const insertRbdBlockSchema = createInsertSchema(rbdBlocksTable).omit({ id: true });
export type InsertRbdBlock = z.infer<typeof insertRbdBlockSchema>;
export type RbdBlock = typeof rbdBlocksTable.$inferSelect;

export const insertRbdConnectionSchema = createInsertSchema(rbdConnectionsTable).omit({ id: true });
export type InsertRbdConnection = z.infer<typeof insertRbdConnectionSchema>;
export type RbdConnection = typeof rbdConnectionsTable.$inferSelect;
