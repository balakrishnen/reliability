import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { lifeDataAnalysesTable, lifeDataPointsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import {
  fitWeibull, fitExponential, fitNormal, fitLognormal,
  computeMTTF, computeBLife, computeReliability, buildReliabilityCurve, buildProbabilityPlot,
  type DataPoint, type DistributionParams
} from "../lib/reliability-math.js";

const router: IRouter = Router();

const PY_ENGINE = process.env["PY_ENGINE_URL"] ?? "http://localhost:8000";

async function pyWeibullMle(dataPoints: DataPoint[]): Promise<null | Record<string, unknown>> {
  try {
    const res = await fetch(`${PY_ENGINE}/compute/weibull-mle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: dataPoints, num_curve_points: 100 }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return await res.json() as Record<string, unknown>;
  } catch {
    return null;
  }
}

router.get("/life-data", async (req, res) => {
  const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
  const analyses = await db.select().from(lifeDataAnalysesTable)
    .where(projectId ? eq(lifeDataAnalysesTable.projectId, projectId) : sql`true`)
    .orderBy(sql`${lifeDataAnalysesTable.createdAt} DESC`);

  const result = await Promise.all(analyses.map(async (a) => {
    const pts = await db.select().from(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, a.id));
    return { ...a, dataPointsCount: pts.length };
  }));

  res.json(result);
});

router.post("/life-data", async (req, res) => {
  const { projectId, name, distributionType, estimationMethod, dataPoints } = req.body;
  const [analysis] = await db.insert(lifeDataAnalysesTable)
    .values({ projectId, name, distributionType, estimationMethod })
    .returning();

  if (dataPoints?.length) {
    await db.insert(lifeDataPointsTable).values(
      dataPoints.map((p: { time: number; suspended?: boolean; quantity?: number }) => ({
        analysisId: analysis.id,
        time: p.time,
        suspended: p.suspended ?? false,
        quantity: p.quantity ?? 1,
      }))
    );
  }

  const pts = await db.select().from(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, analysis.id));
  res.status(201).json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.get("/life-data/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [analysis] = await db.select().from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.id, id));
  if (!analysis) return res.status(404).json({ message: "Not found" });
  const pts = await db.select().from(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, id));
  res.json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.put("/life-data/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, distributionType, estimationMethod, dataPoints } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (distributionType !== undefined) updates.distributionType = distributionType;
  if (estimationMethod !== undefined) updates.estimationMethod = estimationMethod;
  updates.updatedAt = new Date();

  if (Object.keys(updates).length > 0) {
    await db.update(lifeDataAnalysesTable).set(updates).where(eq(lifeDataAnalysesTable.id, id));
  }

  if (dataPoints !== undefined) {
    await db.delete(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, id));
    if (dataPoints.length > 0) {
      await db.insert(lifeDataPointsTable).values(
        dataPoints.map((p: { time: number; suspended?: boolean; quantity?: number }) => ({
          analysisId: id,
          time: p.time,
          suspended: p.suspended ?? false,
          quantity: p.quantity ?? 1,
        }))
      );
    }
  }

  const [analysis] = await db.select().from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.id, id));
  const pts = await db.select().from(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, id));
  res.json({ ...analysis, dataPointsCount: pts.length, dataPoints: pts });
});

router.delete("/life-data/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.id, id));
  res.status(204).send();
});

router.post("/life-data/:id/compute", async (req, res) => {
  const id = parseInt(req.params.id);
  const [analysis] = await db.select().from(lifeDataAnalysesTable).where(eq(lifeDataAnalysesTable.id, id));
  if (!analysis) return res.status(404).json({ message: "Not found" });

  const pts = await db.select().from(lifeDataPointsTable).where(eq(lifeDataPointsTable.analysisId, id));
  const dataPoints: DataPoint[] = pts.map(p => ({
    time: p.time,
    suspended: p.suspended,
    quantity: p.quantity,
  }));

  // For Weibull: delegate to Python engine (MLE with proper censored-data handling via scipy)
  // Falls back to TypeScript rank regression if Python engine is unavailable
  if (analysis.distributionType === "weibull") {
    const pyResult = await pyWeibullMle(dataPoints);
    if (pyResult) {
      const beta = pyResult.beta as number;
      const eta  = pyResult.eta  as number;
      const mttf = pyResult.mttf as number;
      await db.update(lifeDataAnalysesTable).set({
        mttf, beta, eta, mu: null, sigma: null, lambda: null, updatedAt: new Date(),
      }).where(eq(lifeDataAnalysesTable.id, id));
      return res.json({ ...pyResult, engine: "pylife/scipy" });
    }
  }

  // TypeScript fallback for Weibull and primary path for other distributions
  let params: DistributionParams;
  switch (analysis.distributionType) {
    case "exponential": {
      const p = fitExponential(dataPoints);
      params = { type: "exponential", ...p };
      break;
    }
    case "normal": {
      const p = fitNormal(dataPoints);
      params = { type: "normal", ...p };
      break;
    }
    case "lognormal": {
      const p = fitLognormal(dataPoints);
      params = { type: "lognormal", ...p };
      break;
    }
    default: {
      const p = fitWeibull(dataPoints);
      params = { type: "weibull", ...p };
    }
  }

  const mttf = computeMTTF(params);
  const b1Life = computeBLife(params, 1);
  const b5Life = computeBLife(params, 5);
  const b10Life = computeBLife(params, 10);
  const b20Life = computeBLife(params, 20);
  const b50Life = computeBLife(params, 50);
  const b90Life = computeBLife(params, 90);
  const rawCurve = buildReliabilityCurve(params, 100);
  const reliabilityCurve = rawCurve.map(p => ({ time: p.time, reliability: p.reliability }));
  const failureRateCurve = rawCurve.map(p => ({ time: p.time, hazard: p.failureRate }));
  const pdfCurve = rawCurve.map(p => ({ time: p.time, pdf: p.failureRate * p.reliability }));
  const probabilityPlotPoints = buildProbabilityPlot(dataPoints, params);

  const tMin = Math.max(0.01, b1Life * 0.5);
  const tMax = b90Life * 1.5;
  const fittedLine = Array.from({ length: 60 }, (_, i) => {
    const t = tMin * Math.pow(tMax / tMin, i / 59);
    return { time: parseFloat(t.toFixed(4)), unreliability: parseFloat((1 - computeReliability(params, t)).toFixed(6)) };
  });

  const updateData: Record<string, number | null> = {
    mttf,
    beta: params.type === "weibull" ? params.beta : null,
    eta: params.type === "weibull" ? params.eta : null,
    mu: (params.type === "normal" || params.type === "lognormal") ? params.mu : null,
    sigma: (params.type === "normal" || params.type === "lognormal") ? params.sigma : null,
    lambda: params.type === "exponential" ? params.lambda : null,
  };
  await db.update(lifeDataAnalysesTable).set({ ...updateData, updatedAt: new Date() }).where(eq(lifeDataAnalysesTable.id, id));

  res.json({
    ...(params.type === "weibull" ? { beta: params.beta, eta: params.eta } : {}),
    ...(params.type === "exponential" ? { lambda: params.lambda } : {}),
    ...(params.type === "normal" || params.type === "lognormal" ? { mu: params.mu, sigma: params.sigma } : {}),
    mttf,
    b1Life, b5Life, b10Life, b20Life, b50Life, b90Life,
    reliabilityCurve,
    failureRateCurve,
    pdfCurve,
    probabilityPlotPoints,
    fittedLine,
    engine: "typescript",
  });
});

export default router;
