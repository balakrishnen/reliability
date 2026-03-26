import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { snAnalysesTable, snDataPointsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

const PY_ENGINE = process.env["PY_ENGINE_URL"] ?? "http://localhost:8000";

async function callPyEngine(path: string, body: unknown) {
  const res = await fetch(`${PY_ENGINE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Python engine error (${res.status}): ${err}`);
  }
  return res.json();
}

router.get("/sn-analysis", async (req, res) => {
  const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
  const analyses = await db.select().from(snAnalysesTable)
    .where(projectId ? eq(snAnalysesTable.projectId, projectId) : sql`true`)
    .orderBy(sql`${snAnalysesTable.createdAt} DESC`);

  const result = await Promise.all(analyses.map(async (a) => {
    const pts = await db.select().from(snDataPointsTable).where(eq(snDataPointsTable.analysisId, a.id));
    return { ...a, dataPointsCount: pts.length };
  }));

  res.json(result);
});

router.post("/sn-analysis", async (req, res) => {
  const { projectId, name, description, material, method, cycleLimit, dataPoints } = req.body;
  const [analysis] = await db.insert(snAnalysesTable)
    .values({ projectId, name, description, material, method: method ?? "maxlike_full", cycleLimit: cycleLimit ?? 1e7 })
    .returning();

  if (dataPoints?.length) {
    await db.insert(snDataPointsTable).values(
      dataPoints.map((p: { load: number; cycles: number; runout?: boolean }) => ({
        analysisId: analysis.id,
        load: p.load,
        cycles: p.cycles,
        runout: p.runout ?? false,
      }))
    );
  }

  const pts = await db.select().from(snDataPointsTable).where(eq(snDataPointsTable.analysisId, analysis.id));
  res.status(201).json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.get("/sn-analysis/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [analysis] = await db.select().from(snAnalysesTable).where(eq(snAnalysesTable.id, id));
  if (!analysis) return res.status(404).json({ message: "Not found" });
  const pts = await db.select().from(snDataPointsTable).where(eq(snDataPointsTable.analysisId, id));
  res.json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.put("/sn-analysis/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, description, material, method, cycleLimit, dataPoints } = req.body;

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (material !== undefined) updates.material = material;
  if (method !== undefined) updates.method = method;
  if (cycleLimit !== undefined) updates.cycleLimit = cycleLimit;

  await db.update(snAnalysesTable).set(updates).where(eq(snAnalysesTable.id, id));

  if (dataPoints !== undefined) {
    await db.delete(snDataPointsTable).where(eq(snDataPointsTable.analysisId, id));
    if (dataPoints.length > 0) {
      await db.insert(snDataPointsTable).values(
        dataPoints.map((p: { load: number; cycles: number; runout?: boolean }) => ({
          analysisId: id,
          load: p.load,
          cycles: p.cycles,
          runout: p.runout ?? false,
        }))
      );
    }
  }

  const [analysis] = await db.select().from(snAnalysesTable).where(eq(snAnalysesTable.id, id));
  const pts = await db.select().from(snDataPointsTable).where(eq(snDataPointsTable.analysisId, id));
  res.json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.delete("/sn-analysis/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(snAnalysesTable).where(eq(snAnalysesTable.id, id));
  res.status(204).send();
});

router.post("/sn-analysis/:id/compute", async (req, res) => {
  const id = parseInt(req.params.id);
  const [analysis] = await db.select().from(snAnalysesTable).where(eq(snAnalysesTable.id, id));
  if (!analysis) return res.status(404).json({ message: "Not found" });

  const pts = await db.select().from(snDataPointsTable).where(eq(snDataPointsTable.analysisId, id));

  const pyResult = await callPyEngine("/compute/sn-curve", {
    data_points: pts.map(p => ({ load: p.load, cycles: p.cycles, runout: p.runout })),
    method: analysis.method ?? "maxlike_full",
  });

  await db.update(snAnalysesTable).set({
    k: pyResult.k,
    nd: pyResult.nd,
    sd: pyResult.sd,
    ts: pyResult.ts,
    tn: pyResult.tn,
    updatedAt: new Date(),
  }).where(eq(snAnalysesTable.id, id));

  const wohlerCurve: { cycles: number; stress: number }[] = (pyResult.snCurveMedian ?? []).map(
    (pt: { load: number; cycles: number }) => ({ cycles: pt.cycles, stress: pt.load })
  );

  res.json({
    k: pyResult.k,
    nd: pyResult.nd,
    sd: pyResult.sd,
    ts: pyResult.ts,
    tn: pyResult.tn,
    method: pyResult.method,
    failureProbability: pyResult.failureProbability,
    bic: pyResult.bic,
    warnings: pyResult.warnings,
    numPoints: pyResult.numPoints,
    numRunouts: pyResult.numRunouts,
    numFractures: pyResult.numFractures,
    wohlerCurve,
    engine: "pylife/scipy",
  });
});

export default router;
