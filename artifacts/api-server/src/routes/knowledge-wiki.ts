import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { knowledgeWikiPagesTable } from "@workspace/db/schema";
import { eq, isNull, or, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/knowledge-wiki", async (req, res) => {
  try {
    const { projectId } = req.query;

    let rows;
    if (!projectId) {
      rows = await db
        .select()
        .from(knowledgeWikiPagesTable)
        .where(isNull(knowledgeWikiPagesTable.projectId))
        .orderBy(knowledgeWikiPagesTable.updatedAt);
    } else {
      rows = await db
        .select()
        .from(knowledgeWikiPagesTable)
        .where(
          or(
            isNull(knowledgeWikiPagesTable.projectId),
            eq(knowledgeWikiPagesTable.projectId, Number(projectId))
          )
        )
        .orderBy(knowledgeWikiPagesTable.updatedAt);
    }

    res.json(rows);
  } catch (err) {
    console.error("Error listing wiki pages:", err);
    res.status(500).json({ error: "Failed to list wiki pages" });
  }
});

router.delete("/knowledge-wiki/by-doc/:docId", async (req, res) => {
  try {
    const docId = Number(req.params.docId);
    await db
      .delete(knowledgeWikiPagesTable)
      .where(eq(knowledgeWikiPagesTable.sourceDocId, docId));
    res.status(204).send();
  } catch (err) {
    console.error("Error deleting wiki pages:", err);
    res.status(500).json({ error: "Failed to delete wiki pages" });
  }
});

export default router;
