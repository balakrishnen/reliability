import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { fracasReportsTable } from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/fracas", async (req, res) => {
  const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
  const status = req.query.status as string | undefined;

  const conditions = [];
  if (projectId) conditions.push(eq(fracasReportsTable.projectId, projectId));
  if (status) conditions.push(eq(fracasReportsTable.status, status));

  const reports = await db.select().from(fracasReportsTable)
    .where(conditions.length > 0 ? and(...conditions) : sql`true`)
    .orderBy(sql`${fracasReportsTable.createdAt} DESC`);

  res.json(reports);
});

router.post("/fracas", async (req, res) => {
  const { projectId, title, description, failureDate, system, subsystem, component, failureMode, severity, assignedTo } = req.body;

  const count = await db.select({ count: sql<number>`count(*)` }).from(fracasReportsTable)
    .where(eq(fracasReportsTable.projectId, projectId));
  const num = (Number(count[0].count) + 1).toString().padStart(4, "0");
  const reportNumber = `FR-${num}`;

  const [report] = await db.insert(fracasReportsTable).values({
    projectId, reportNumber, title, description, failureDate, system, subsystem, component, failureMode, severity, assignedTo, status: "open",
  }).returning();

  res.status(201).json(report);
});

router.get("/fracas/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [report] = await db.select().from(fracasReportsTable).where(eq(fracasReportsTable.id, id));
  if (!report) return res.status(404).json({ message: "Not found" });
  res.json(report);
});

router.put("/fracas/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;
  const fields = ["title", "description", "failureDate", "system", "subsystem", "component", "failureMode", "rootCause", "correctiveAction", "status", "severity", "assignedTo", "closedDate"];
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  for (const f of fields) {
    if (body[f] !== undefined) updates[f] = body[f];
  }

  await db.update(fracasReportsTable).set(updates).where(eq(fracasReportsTable.id, id));
  const [report] = await db.select().from(fracasReportsTable).where(eq(fracasReportsTable.id, id));
  res.json(report);
});

router.delete("/fracas/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(fracasReportsTable).where(eq(fracasReportsTable.id, id));
  res.status(204).send();
});

export default router;
