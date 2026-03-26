import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { fmeaStudiesTable, fmeaFailureModesTable } from "@workspace/db/schema";
import { eq, sql, count, avg, gt } from "drizzle-orm";

const router: IRouter = Router();

router.get("/fmea", async (req, res) => {
  const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
  const studies = await db.select().from(fmeaStudiesTable)
    .where(projectId ? eq(fmeaStudiesTable.projectId, projectId) : sql`true`)
    .orderBy(sql`${fmeaStudiesTable.createdAt} DESC`);

  const result = await Promise.all(studies.map(async (s) => {
    const [fmCount] = await db.select({ count: count() }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.studyId, s.id));
    const [highRpn] = await db.select({ count: count() }).from(fmeaFailureModesTable)
      .where(eq(fmeaFailureModesTable.studyId, s.id));
    const modes = await db.select({ rpn: fmeaFailureModesTable.rpn }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.studyId, s.id));
    const highRpnCount = modes.filter(m => m.rpn > 200).length;
    const avgRpn = modes.length > 0 ? modes.reduce((s, m) => s + m.rpn, 0) / modes.length : null;
    return {
      ...s,
      failureModeCount: Number(fmCount.count),
      highRpnCount,
      averageRpn: avgRpn,
    };
  }));

  res.json(result);
});

router.post("/fmea", async (req, res) => {
  const { projectId, name, systemName, revision } = req.body;
  const [study] = await db.insert(fmeaStudiesTable)
    .values({ projectId, name, systemName, revision: revision ?? "A" })
    .returning();
  res.status(201).json({ ...study, failureModeCount: 0, highRpnCount: 0, averageRpn: null });
});

router.get("/fmea/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [study] = await db.select().from(fmeaStudiesTable).where(eq(fmeaStudiesTable.id, id));
  if (!study) return res.status(404).json({ message: "Not found" });
  const failureModes = await db.select().from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.studyId, id));
  const highRpnCount = failureModes.filter(m => m.rpn > 200).length;
  const avgRpn = failureModes.length > 0 ? failureModes.reduce((s, m) => s + m.rpn, 0) / failureModes.length : null;
  res.json({ ...study, failureModeCount: failureModes.length, highRpnCount, averageRpn: avgRpn, failureModes });
});

router.put("/fmea/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, systemName, revision } = req.body;

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (systemName !== undefined) updates.systemName = systemName;
  if (revision !== undefined) updates.revision = revision;

  await db.update(fmeaStudiesTable).set(updates).where(eq(fmeaStudiesTable.id, id));

  const [study] = await db.select().from(fmeaStudiesTable).where(eq(fmeaStudiesTable.id, id));
  if (!study) return res.status(404).json({ message: "Not found" });

  const failureModes = await db.select({ rpn: fmeaFailureModesTable.rpn }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.studyId, id));
  const highRpnCount = failureModes.filter(m => m.rpn > 200).length;
  const avgRpn = failureModes.length > 0 ? failureModes.reduce((s, m) => s + m.rpn, 0) / failureModes.length : null;

  res.json({ ...study, failureModeCount: failureModes.length, highRpnCount, averageRpn: avgRpn });
});

router.delete("/fmea/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(fmeaStudiesTable).where(eq(fmeaStudiesTable.id, id));
  res.status(204).send();
});

router.post("/fmea/:id/failure-modes", async (req, res) => {
  const studyId = parseInt(req.params.id);
  const { component, function: func, failureMode, failureEffect, failureCause, severity, occurrence, detection, currentControls, recommendedActions, responsibility, targetDate } = req.body;
  const rpn = severity * occurrence * detection;
  const [mode] = await db.insert(fmeaFailureModesTable).values({
    studyId, component, function: func, failureMode, failureEffect, failureCause,
    severity, occurrence, detection, rpn, currentControls, recommendedActions, responsibility, targetDate,
  }).returning();
  res.status(201).json(mode);
});

router.put("/fmea/failure-modes/:modeId", async (req, res) => {
  const modeId = parseInt(req.params.modeId);
  const body = req.body;

  const updates: Record<string, unknown> = {};
  const fields = ["component", "function", "failureMode", "failureEffect", "failureCause", "severity", "occurrence", "detection", "currentControls", "recommendedActions", "responsibility", "targetDate", "actionTaken", "revisedSeverity", "revisedOccurrence", "revisedDetection"];
  for (const f of fields) {
    if (body[f] !== undefined) updates[f] = body[f];
  }

  const s = body.severity ?? (await db.select({ severity: fmeaFailureModesTable.severity }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.id, modeId)))[0]?.severity ?? 1;
  const o = body.occurrence ?? (await db.select({ occurrence: fmeaFailureModesTable.occurrence }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.id, modeId)))[0]?.occurrence ?? 1;
  const d = body.detection ?? (await db.select({ detection: fmeaFailureModesTable.detection }).from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.id, modeId)))[0]?.detection ?? 1;
  updates.rpn = s * o * d;

  if (body.revisedSeverity !== undefined && body.revisedOccurrence !== undefined && body.revisedDetection !== undefined) {
    updates.revisedRpn = body.revisedSeverity * body.revisedOccurrence * body.revisedDetection;
  }

  await db.update(fmeaFailureModesTable).set(updates).where(eq(fmeaFailureModesTable.id, modeId));

  const [updated] = await db.select().from(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.id, modeId));
  res.json(updated);
});

router.delete("/fmea/failure-modes/:modeId", async (req, res) => {
  const modeId = parseInt(req.params.modeId);
  await db.delete(fmeaFailureModesTable).where(eq(fmeaFailureModesTable.id, modeId));
  res.status(204).send();
});

export default router;
