import { Router, type IRouter } from "express";
import multer from "multer";
import { db } from "@workspace/db";
import { knowledgeDocsTable, knowledgeWikiPagesTable } from "@workspace/db/schema";
import { eq, isNull, or, and } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// ─── Text extraction ───────────────────────────────────────────────────────────

async function extractText(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
  const ext = filename.split(".").pop()?.toLowerCase();

  if (ext === "pdf" || mimetype === "application/pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText();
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

// ─── Wiki compilation ──────────────────────────────────────────────────────────

interface WikiPage {
  title: string;
  slug: string;
  content: string;
  tags: string[];
}

async function compileToWiki(
  docId: number,
  projectId: number | null,
  docTitle: string,
  extractedText: string
): Promise<WikiPage[]> {
  const truncated = extractedText.slice(0, 40000);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: `You are an expert reliability engineering knowledge extraction agent. Your job is to read technical documents and extract structured, actionable knowledge into wiki pages optimized for reliability engineers and AI analysis agents.

Each wiki page should be dense with specific engineering data: MTBF values, failure rates, Weibull parameters (β, η), test results, design limits, material specs, corrective action records, standards citations.

Return ONLY a valid JSON object with this structure — no markdown wrapper, no explanation:
{
  "pages": [
    {
      "title": "Descriptive page title",
      "slug": "kebab-case-slug",
      "content": "## Section\\n\\nContent with specific numbers and data...",
      "tags": ["tag1", "tag2"]
    }
  ]
}

Valid tags (use only these): failure-rates, components, standards, test-data, requirements, design-guidelines, fmea-data, mtbf-mttf, weibull-parameters, corrective-actions, environmental-factors, materials, load-stress, qualification, maintenance

Guidelines:
- Create 3-8 focused pages per document (more for large technical specs)
- Each page covers exactly one topic — do not mix unrelated concepts
- Use markdown headers (##, ###) and tables where appropriate
- Always include specific numbers from the source: λ, β, η, MTBF, test hours, sample sizes, stress levels
- Slugs must be globally unique and descriptive (include component name and topic)`,
    messages: [
      {
        role: "user",
        content: `Extract wiki pages from this reliability engineering document.

Document title: ${docTitle}
Project context: ${projectId ? `Project ID ${projectId}` : "Global knowledge base"}

Document content:
${truncated}`,
      },
    ],
  });

  const raw = response.content[0].type === "text" ? response.content[0].text : "";

  // Strip optional markdown code fences and isolate the outermost JSON object
  let candidate = raw.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace < 0) throw new Error("No JSON found in Claude response");
  candidate = candidate.slice(firstBrace, lastBrace + 1);

  let parsed: { pages: WikiPage[] };
  try {
    parsed = JSON.parse(candidate) as { pages: WikiPage[] };
  } catch (e) {
    // Common Claude failure: control chars (literal newlines) in string values.
    // Strip raw control characters that JSON.parse rejects.
    const cleaned = candidate.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
    try {
      parsed = JSON.parse(cleaned) as { pages: WikiPage[] };
    } catch (e2) {
      // Last resort: log a snippet around the original failure point for debugging
      const pos = (e as SyntaxError).message.match(/position (\d+)/)?.[1];
      if (pos) {
        const p = parseInt(pos);
        console.error(`[knowledge-docs] JSON parse failed at pos ${p}:`,
          candidate.slice(Math.max(0, p - 80), Math.min(candidate.length, p + 80)));
      }
      throw e2;
    }
  }
  if (!Array.isArray(parsed.pages)) throw new Error("Invalid wiki page format");

  return parsed.pages.filter(
    p => p.title && p.slug && p.content
  );
}

async function runCompilation(docId: number): Promise<void> {
  try {
    await db
      .update(knowledgeDocsTable)
      .set({ compilationStatus: "compiling" })
      .where(eq(knowledgeDocsTable.id, docId));

    const [doc] = await db
      .select()
      .from(knowledgeDocsTable)
      .where(eq(knowledgeDocsTable.id, docId));

    if (!doc) throw new Error("Doc not found");

    const pages = await compileToWiki(doc.id, doc.projectId, doc.title, doc.extractedText);

    await db
      .delete(knowledgeWikiPagesTable)
      .where(eq(knowledgeWikiPagesTable.sourceDocId, docId));

    if (pages.length > 0) {
      await db.insert(knowledgeWikiPagesTable).values(
        pages.map(p => ({
          projectId: doc.projectId,
          sourceDocId: docId,
          slug: p.slug,
          title: p.title,
          content: p.content,
          tags: p.tags,
        }))
      );
    }

    await db
      .update(knowledgeDocsTable)
      .set({ compilationStatus: "compiled", wikiPageCount: pages.length })
      .where(eq(knowledgeDocsTable.id, docId));
  } catch (err) {
    console.error(`Wiki compilation failed for doc ${docId}:`, err);
    await db
      .update(knowledgeDocsTable)
      .set({ compilationStatus: "failed" })
      .where(eq(knowledgeDocsTable.id, docId));
  }
}

// ─── Routes ────────────────────────────────────────────────────────────────────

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
        compilationStatus: "pending",
        wikiPageCount: 0,
      })
      .returning();

    const { extractedText: _et, ...summary } = doc;
    res.status(201).json(summary);

    // Trigger wiki compilation in the background (non-blocking)
    runCompilation(doc.id).catch(err =>
      console.error("Background compilation error:", err)
    );
  } catch (err) {
    console.error("Error uploading knowledge doc:", err);
    res.status(500).json({ error: "Failed to upload document" });
  }
});

router.post("/knowledge-docs/:id/compile", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [doc] = await db
      .select({ id: knowledgeDocsTable.id })
      .from(knowledgeDocsTable)
      .where(eq(knowledgeDocsTable.id, id));

    if (!doc) return res.status(404).json({ error: "Document not found" });

    res.json({ status: "compiling", docId: id });

    runCompilation(id).catch(err =>
      console.error("Recompile error:", err)
    );
  } catch (err) {
    console.error("Error triggering compilation:", err);
    res.status(500).json({ error: "Failed to trigger compilation" });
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
    await db
      .delete(knowledgeWikiPagesTable)
      .where(eq(knowledgeWikiPagesTable.sourceDocId, id));
    await db.delete(knowledgeDocsTable).where(eq(knowledgeDocsTable.id, id));
    res.status(204).send();
  } catch (err) {
    console.error("Error deleting knowledge doc:", err);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

export default router;
