import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { buildOrchestratorSystemPrompt, buildSystemPrompt, type AgentType } from "./agent-prompts.js";
import { buildProjectContext, getProjectSystems } from "./project-context.js";

const router: IRouter = Router();

router.get("/anthropic/conversations", async (req, res) => {
  try {
    const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
    const rows = await db
      .select()
      .from(conversations)
      .where(projectId ? eq(conversations.projectId, projectId) : undefined)
      .orderBy(desc(conversations.updatedAt));
    res.json(rows);
  } catch (err) {
    console.error("Error listing conversations:", err);
    res.status(500).json({ error: "Failed to list conversations" });
  }
});

router.post("/anthropic/conversations", async (req, res) => {
  try {
    const { title, projectId, agentType } = req.body as {
      title: string;
      projectId: number;
      agentType?: string;
    };
    if (!title || !projectId) {
      return res.status(400).json({ error: "title and projectId are required" });
    }
    const [conv] = await db
      .insert(conversations)
      .values({ title, agentType: agentType ?? "orchestrator", projectId })
      .returning();
    res.status(201).json(conv);
  } catch (err) {
    console.error("Error creating conversation:", err);
    res.status(500).json({ error: "Failed to create conversation" });
  }
});

router.get("/anthropic/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return res.status(404).json({ error: "Conversation not found" });
    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);
    res.json({ ...conv, messages: msgs });
  } catch (err) {
    console.error("Error getting conversation:", err);
    res.status(500).json({ error: "Failed to get conversation" });
  }
});

router.patch("/anthropic/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title } = req.body as { title: string };
    const [conv] = await db
      .update(conversations)
      .set({ title, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    res.json(conv);
  } catch (err) {
    console.error("Error updating conversation:", err);
    res.status(500).json({ error: "Failed to update conversation" });
  }
});

router.delete("/anthropic/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(conversations).where(eq(conversations.id, id));
    res.status(204).send();
  } catch (err) {
    console.error("Error deleting conversation:", err);
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

router.post("/anthropic/conversations/:id/messages", async (req, res) => {
  const id = parseInt(req.params.id);
  const { content } = req.body as { content: string };

  if (!content?.trim()) {
    return res.status(400).json({ error: "content is required" });
  }

  try {
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return res.status(404).json({ error: "Conversation not found" });

    await db.insert(messages).values({
      conversationId: id,
      role: "user",
      content: content.trim(),
    });

    const chatHistory = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);

    const userMessageCount = chatHistory.filter(m => m.role === "user").length;
    const isFirstMessage = userMessageCount === 1;

    const [projectContext, projectSystems] = await Promise.all([
      buildProjectContext(conv.projectId),
      getProjectSystems(conv.projectId),
    ]);

    const systemPrompt = conv.agentType === "orchestrator"
      ? buildOrchestratorSystemPrompt(projectContext, projectSystems)
      : buildSystemPrompt(conv.agentType as AgentType, projectContext);

    const chatMessages = chatHistory.map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.write(`data: ${JSON.stringify({ type: "status", text: "Analyzing your question…" })}\n\n`);

    let fullResponse = "";

    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: systemPrompt,
      messages: chatMessages,
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        fullResponse += event.delta.text;
        res.write(`data: ${JSON.stringify({ type: "content", text: event.delta.text })}\n\n`);
      }
    }

    await db.insert(messages).values({
      conversationId: id,
      role: "assistant",
      content: fullResponse,
    });

    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, id));

    if (isFirstMessage) {
      const autoTitle = content.trim().slice(0, 60) + (content.trim().length > 60 ? "…" : "");
      await db
        .update(conversations)
        .set({ title: autoTitle })
        .where(eq(conversations.id, id));
      res.write(`data: ${JSON.stringify({ type: "title_update", title: autoTitle })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    res.end();
  } catch (err) {
    console.error("Error streaming agent response:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to get agent response" });
    } else {
      res.write(`data: ${JSON.stringify({ type: "error", message: "Stream error occurred" })}\n\n`);
      res.end();
    }
  }
});

export default router;
