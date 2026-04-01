import { boolean, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const agentConfigsTable = pgTable("agent_configs", {
  id: serial("id").primaryKey(),
  agentType: text("agent_type").notNull().unique(),
  displayName: text("display_name").notNull(),
  missionText: text("mission_text").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertAgentConfigSchema = createInsertSchema(agentConfigsTable).omit({
  id: true,
  updatedAt: true,
});

export type AgentConfig = typeof agentConfigsTable.$inferSelect;
export type InsertAgentConfig = z.infer<typeof insertAgentConfigSchema>;

export const DEFAULT_AGENT_CONFIGS: InsertAgentConfig[] = [
  {
    agentType: "discovery",
    displayName: "Discovery Specialist",
    isActive: true,
    missionText:
      "Identifies failure modes. Scans FMEA coverage gaps (failure modes in FRACAS missing from FMEA), detects systemic failure patterns (3+ reports on same component), surfaces unmitigated high-severity risks (S≥8, no action), cross-references failure signatures against recall patterns.",
  },
  {
    agentType: "analysis",
    displayName: "Analysis Specialist",
    isActive: true,
    missionText:
      "Quantifies failure modes. Interprets Weibull parameters (β<1 infant mortality, β≈1 random, 1<β<3 early wear-out, β≥3 rapid wear-out), evaluates RBD system reliability and B10 life vs. targets, assesses ALT/HALT test adequacy, maintains model honesty by reporting confidence bounds.",
  },
  {
    agentType: "resolution",
    displayName: "Resolution Specialist",
    isActive: true,
    missionText:
      "Removes failure modes. Drafts corrective action plans (design-out > design guard > warning > process control > maintenance), plans verification tests (binomial, time-terminated χ², SPRT), tracks closure effectiveness, generates design-out reports tracing detection → root cause → action → verification → closure.",
  },
];
