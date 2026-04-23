import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { toolArtifactsTable } from "@workspace/db/schema";
import { and, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/tool-artifacts?projectId=X&toolType=Y
router.get("/tool-artifacts", async (req, res) => {
  try {
    const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
    const toolType = req.query.toolType as string | undefined;

    const conditions = [] as ReturnType<typeof eq>[];
    if (projectId !== undefined && !Number.isNaN(projectId)) {
      conditions.push(eq(toolArtifactsTable.projectId, projectId));
    }
    if (toolType) {
      conditions.push(eq(toolArtifactsTable.toolType, toolType));
    }

    const rows = await db
      .select()
      .from(toolArtifactsTable)
      .where(conditions.length > 0 ? and(...conditions) : sql`true`)
      .orderBy(sql`${toolArtifactsTable.updatedAt} DESC`);
    res.json(rows);
  } catch (err) {
    console.error("[tool-artifacts] list error", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.post("/tool-artifacts", async (req, res) => {
  try {
    const { projectId, toolType, name, description, config, results } = req.body ?? {};
    if (!toolType || typeof toolType !== "string") {
      return res.status(400).json({ error: "toolType is required" });
    }
    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "name is required" });
    }
    const [row] = await db
      .insert(toolArtifactsTable)
      .values({
        projectId: typeof projectId === "number" ? projectId : projectId ? Number(projectId) : null,
        toolType,
        name,
        description: description ?? null,
        config: config ?? {},
        results: results ?? null,
      })
      .returning();
    res.status(201).json(row);
  } catch (err) {
    console.error("[tool-artifacts] create error", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.get("/tool-artifacts/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [row] = await db.select().from(toolArtifactsTable).where(eq(toolArtifactsTable.id, id));
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.put("/tool-artifacts/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { projectId, name, description, config, results } = req.body ?? {};
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (projectId !== undefined) updates.projectId = projectId === null ? null : Number(projectId);
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (config !== undefined) updates.config = config;
    if (results !== undefined) updates.results = results;
    await db.update(toolArtifactsTable).set(updates).where(eq(toolArtifactsTable.id, id));
    const [row] = await db.select().from(toolArtifactsTable).where(eq(toolArtifactsTable.id, id));
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.delete("/tool-artifacts/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(toolArtifactsTable).where(eq(toolArtifactsTable.id, id));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

export default router;
