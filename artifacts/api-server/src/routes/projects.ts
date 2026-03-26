import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { projectsTable, lifeDataAnalysesTable, rbdDiagramsTable, fmeaStudiesTable, fracasReportsTable } from "@workspace/db/schema";
import { eq, count, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/projects", async (_req, res) => {
  const projects = await db.select().from(projectsTable).orderBy(sql`${projectsTable.createdAt} DESC`);

  const enriched = await Promise.all(projects.map(async (p) => {
    const [ldCount] = await db.select({ count: count() }).from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.projectId, p.id));
    const [rbdCount] = await db.select({ count: count() }).from(rbdDiagramsTable).where(eq(rbdDiagramsTable.projectId, p.id));
    const [fmeaCount] = await db.select({ count: count() }).from(fmeaStudiesTable).where(eq(fmeaStudiesTable.projectId, p.id));
    const [fracasCount] = await db.select({ count: count() }).from(fracasReportsTable).where(eq(fracasReportsTable.projectId, p.id));
    return {
      ...p,
      analysesCount: Number(ldCount.count),
      rbdCount: Number(rbdCount.count),
      fmeaCount: Number(fmeaCount.count),
      fracasCount: Number(fracasCount.count),
    };
  }));

  res.json(enriched);
});

router.post("/projects", async (req, res) => {
  const { name, description } = req.body;
  const [project] = await db.insert(projectsTable).values({ name, description, status: "active" }).returning();

  res.status(201).json({
    ...project,
    analysesCount: 0, rbdCount: 0, fmeaCount: 0, fracasCount: 0,
  });
});

router.get("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) return res.status(404).json({ message: "Not found" });

  const [ldCount] = await db.select({ count: count() }).from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.projectId, id));
  const [rbdCount] = await db.select({ count: count() }).from(rbdDiagramsTable).where(eq(rbdDiagramsTable.projectId, id));
  const [fmeaCount] = await db.select({ count: count() }).from(fmeaStudiesTable).where(eq(fmeaStudiesTable.projectId, id));
  const [fracasCount] = await db.select({ count: count() }).from(fracasReportsTable).where(eq(fracasReportsTable.projectId, id));

  res.json({
    ...project,
    analysesCount: Number(ldCount.count),
    rbdCount: Number(rbdCount.count),
    fmeaCount: Number(fmeaCount.count),
    fracasCount: Number(fracasCount.count),
  });
});

router.put("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, description, status } = req.body;

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (status !== undefined) updates.status = status;

  await db.update(projectsTable).set(updates).where(eq(projectsTable.id, id));

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) return res.status(404).json({ message: "Not found" });

  const [ldCount] = await db.select({ count: count() }).from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.projectId, id));
  const [rbdCount] = await db.select({ count: count() }).from(rbdDiagramsTable).where(eq(rbdDiagramsTable.projectId, id));
  const [fmeaCount] = await db.select({ count: count() }).from(fmeaStudiesTable).where(eq(fmeaStudiesTable.projectId, id));
  const [fracasCount] = await db.select({ count: count() }).from(fracasReportsTable).where(eq(fracasReportsTable.projectId, id));

  res.json({
    ...project,
    analysesCount: Number(ldCount.count),
    rbdCount: Number(rbdCount.count),
    fmeaCount: Number(fmeaCount.count),
    fracasCount: Number(fracasCount.count),
  });
});

router.delete("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(projectsTable).where(eq(projectsTable.id, id));
  res.status(204).send();
});

export default router;
