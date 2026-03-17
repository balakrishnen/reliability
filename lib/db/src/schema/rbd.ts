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
  redundancyType: text("redundancy_type").default("none"),
  kValue: integer("k_value"),
  nValue: integer("n_value"),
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
