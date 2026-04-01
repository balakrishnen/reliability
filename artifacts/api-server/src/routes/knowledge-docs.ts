import { Router, type IRouter } from "express";
import multer from "multer";
import { db } from "@workspace/db";
import { knowledgeDocsTable } from "@workspace/db/schema";
import { eq, isNull, or, and } from "drizzle-orm";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

async function extractText(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
  const ext = filename.split(".").pop()?.toLowerCase();

  if (ext === "pdf" || mimetype === "application/pdf") {
    const pdfParse = (await import("pdf-parse")).default;
    const result = await pdfParse(buffer);
    return result.text;
  }

  if (ext === "docx" || mimetype.includes("wordprocessingml") || mimetype.includes("openxmlformats")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (ext === "txt" || mimetype === "text/plain") {
    return buffer.toString("utf-8");
  }

  throw new Error(`Unsupported file type: ${ext ?? mimetype}. Upload PDF, DOCX, or TXT.`);
}

router.get("/knowledge-docs", async (req, res) => {
  try {
    const { projectId, scope } = req.query;

    let rows;
    if (!projectId || scope === "global") {
      rows = await db
        .select()
        .from(knowledgeDocsTable)
        .where(isNull(knowledgeDocsTable.projectId))
        .orderBy(knowledgeDocsTable.createdAt);
    } else if (scope === "all") {
      rows = await db
        .select()
        .from(knowledgeDocsTable)
        .where(
          or(
            isNull(knowledgeDocsTable.projectId),
            eq(knowledgeDocsTable.projectId, Number(projectId))
          )
        )
        .orderBy(knowledgeDocsTable.createdAt);
    } else {
      rows = await db
        .select()
        .from(knowledgeDocsTable)
        .where(eq(knowledgeDocsTable.projectId, Number(projectId)))
        .orderBy(knowledgeDocsTable.createdAt);
    }

    res.json(rows.map(({ extractedText: _, ...d }) => d));
  } catch (err) {
    console.error("Error listing knowledge docs:", err);
    res.status(500).json({ error: "Failed to list documents" });
  }
});

router.post("/knowledge-docs/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const { originalname, buffer, mimetype, size } = req.file;
    const { title, projectId } = req.body as { title?: string; projectId?: string };

    let extractedText: string;
    try {
      extractedText = await extractText(buffer, originalname, mimetype);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Extraction failed";
      return res.status(400).json({ error: msg });
    }

    if (!extractedText.trim()) {
      return res.status(400).json({ error: "Could not extract any text from this file." });
    }

    const ext = originalname.split(".").pop()?.toLowerCase() ?? "unknown";
    const [doc] = await db
      .insert(knowledgeDocsTable)
      .values({
        title: title?.trim() || originalname,
        filename: originalname,
        fileType: ext,
        extractedText,
        projectId: projectId ? Number(projectId) : null,
        isActive: true,
        fileSizeBytes: size,
      })
      .returning();

    const { extractedText: _et, ...summary } = doc;
    res.status(201).json(summary);
  } catch (err) {
    console.error("Error uploading knowledge doc:", err);
    res.status(500).json({ error: "Failed to upload document" });
  }
});

router.patch("/knowledge-docs/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, isActive } = req.body as { title?: string; isActive?: boolean };

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates.title = title;
    if (isActive !== undefined) updates.isActive = isActive;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    const [doc] = await db
      .update(knowledgeDocsTable)
      .set(updates)
      .where(eq(knowledgeDocsTable.id, id))
      .returning();

    if (!doc) return res.status(404).json({ error: "Document not found" });
    const { extractedText: _, ...summary } = doc;
    res.json(summary);
  } catch (err) {
    console.error("Error updating knowledge doc:", err);
    res.status(500).json({ error: "Failed to update document" });
  }
});

router.delete("/knowledge-docs/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(knowledgeDocsTable).where(eq(knowledgeDocsTable.id, id));
    res.status(204).send();
  } catch (err) {
    console.error("Error deleting knowledge doc:", err);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

export default router;
