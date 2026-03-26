import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  projectsTable,
  lifeDataAnalysesTable,
  rbdDiagramsTable,
  fmeaStudiesTable,
  fmeaFailureModesTable,
  fracasReportsTable,
} from "@workspace/db/schema";
import { eq, sql, count } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res) => {
  const [totalProjects] = await db.select({ count: count() }).from(projectsTable);
  const [activeProjects] = await db.select({ count: count() }).from(projectsTable).where(eq(projectsTable.status, "active"));
  const [totalAnalyses] = await db.select({ count: count() }).from(lifeDataAnalysesTable);
  const [totalRbdDiagrams] = await db.select({ count: count() }).from(rbdDiagramsTable);
  const [totalFmeaStudies] = await db.select({ count: count() }).from(fmeaStudiesTable);
  const [totalFracasReports] = await db.select({ count: count() }).from(fracasReportsTable);
  const [openFracasReports] = await db.select({ count: count() }).from(fracasReportsTable).where(eq(fracasReportsTable.status, "open"));
  const [criticalFracasReports] = await db.select({ count: count() }).from(fracasReportsTable)
    .where(sql`${fracasReportsTable.severity} = 'critical' AND ${fracasReportsTable.status} != 'closed'`);

  const allModes = await db.select({ rpn: fmeaFailureModesTable.rpn }).from(fmeaFailureModesTable);
  const highRpnFailureModes = allModes.filter(m => m.rpn >= 200).length;

  const recentProjects = await db.select({ id: projectsTable.id, name: projectsTable.name, updatedAt: projectsTable.updatedAt })
    .from(projectsTable).orderBy(sql`${projectsTable.updatedAt} DESC`).limit(5);
  const recentAnalyses = await db.select({ id: lifeDataAnalysesTable.id, name: lifeDataAnalysesTable.name, updatedAt: lifeDataAnalysesTable.updatedAt })
    .from(lifeDataAnalysesTable).orderBy(sql`${lifeDataAnalysesTable.updatedAt} DESC`).limit(5);
  const recentFracas = await db.select({ id: fracasReportsTable.id, name: fracasReportsTable.title, updatedAt: fracasReportsTable.updatedAt })
    .from(fracasReportsTable).orderBy(sql`${fracasReportsTable.updatedAt} DESC`).limit(5);
  const recentFmea = await db.select({ id: fmeaStudiesTable.id, name: fmeaStudiesTable.name, updatedAt: fmeaStudiesTable.updatedAt })
    .from(fmeaStudiesTable).orderBy(sql`${fmeaStudiesTable.updatedAt} DESC`).limit(5);

  const allActivity = [
    ...recentProjects.map(p => ({ type: "project" as const, action: "updated", name: p.name, timestamp: p.updatedAt.toISOString() })),
    ...recentAnalyses.map(a => ({ type: "life_data" as const, action: "updated", name: a.name, timestamp: a.updatedAt.toISOString() })),
    ...recentFracas.map(f => ({ type: "fracas" as const, action: "updated", name: f.name, timestamp: f.updatedAt.toISOString() })),
    ...recentFmea.map(f => ({ type: "fmea" as const, action: "updated", name: f.name, timestamp: f.updatedAt.toISOString() })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 20);

  res.json({
    totalProjects: Number(totalProjects.count),
    activeProjects: Number(activeProjects.count),
    totalAnalyses: Number(totalAnalyses.count),
    totalRbdDiagrams: Number(totalRbdDiagrams.count),
    totalFmeaStudies: Number(totalFmeaStudies.count),
    totalFracasReports: Number(totalFracasReports.count),
    openFracasReports: Number(openFracasReports.count),
    criticalFracasReports: Number(criticalFracasReports.count),
    highRpnFailureModes,
    recentActivity: allActivity,
  });
});

export default router;
