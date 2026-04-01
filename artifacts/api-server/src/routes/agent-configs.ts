import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { agentConfigsTable, DEFAULT_AGENT_CONFIGS } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

async function seedIfEmpty() {
  const existing = await db.select().from(agentConfigsTable);
  if (existing.length === 0) {
    await db.insert(agentConfigsTable).values(DEFAULT_AGENT_CONFIGS);
  }
}

router.get("/agent-configs", async (_req, res) => {
  try {
    await seedIfEmpty();
    const configs = await db
      .select()
      .from(agentConfigsTable)
      .orderBy(agentConfigsTable.agentType);
    res.json(configs);
  } catch (err) {
    console.error("Error fetching agent configs:", err);
    res.status(500).json({ error: "Failed to fetch agent configs" });
  }
});

router.put("/agent-configs/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const { missionText, isActive } = req.body as {
      missionText?: string;
      isActive?: boolean;
    };

    const updates: Partial<typeof agentConfigsTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (missionText !== undefined) updates.missionText = missionText.trim();
    if (isActive !== undefined) updates.isActive = isActive;

    const [updated] = await db
      .update(agentConfigsTable)
      .set(updates)
      .where(eq(agentConfigsTable.agentType, type))
      .returning();

    if (!updated) return res.status(404).json({ error: "Agent config not found" });
    res.json(updated);
  } catch (err) {
    console.error("Error updating agent config:", err);
    res.status(500).json({ error: "Failed to update agent config" });
  }
});

router.post("/agent-configs/reset", async (_req, res) => {
  try {
    await db.delete(agentConfigsTable);
    const configs = await db
      .insert(agentConfigsTable)
      .values(DEFAULT_AGENT_CONFIGS)
      .returning();
    res.json(configs);
  } catch (err) {
    console.error("Error resetting agent configs:", err);
    res.status(500).json({ error: "Failed to reset agent configs" });
  }
});

export default router;
