import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { rbdDiagramsTable, rbdBlocksTable, rbdConnectionsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { computeReliability, type DistributionParams } from "../lib/reliability-math.js";

const router: IRouter = Router();

async function getDiagramDetail(id: number) {
  const [diagram] = await db.select().from(rbdDiagramsTable).where(eq(rbdDiagramsTable.id, id));
  if (!diagram) return null;
  const blocks = await db.select().from(rbdBlocksTable).where(eq(rbdBlocksTable.diagramId, id));
  const connections = await db.select().from(rbdConnectionsTable).where(eq(rbdConnectionsTable.diagramId, id));
  return { ...diagram, blockCount: blocks.length, blocks, connections };
}

router.get("/rbd", async (req, res) => {
  const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
  const diagrams = await db.select().from(rbdDiagramsTable)
    .where(projectId ? eq(rbdDiagramsTable.projectId, projectId) : sql`true`)
    .orderBy(sql`${rbdDiagramsTable.createdAt} DESC`);

  const result = await Promise.all(diagrams.map(async (d) => {
    const blocks = await db.select().from(rbdBlocksTable).where(eq(rbdBlocksTable.diagramId, d.id));
    return { ...d, blockCount: blocks.length };
  }));

  res.json(result);
});

router.post("/rbd", async (req, res) => {
  const { projectId, name, description, blocks: blockInput, connections: connInput } = req.body;
  const [diagram] = await db.insert(rbdDiagramsTable).values({ projectId, name, description }).returning();

  if (blockInput?.length) {
    await db.insert(rbdBlocksTable).values(
      blockInput.map((b: Record<string, unknown>) => ({ ...b, diagramId: diagram.id }))
    );
  }

  const detail = await getDiagramDetail(diagram.id);
  if (connInput?.length && detail?.blocks.length) {
    const blockMap = Object.fromEntries(detail.blocks.map((b, i) => [i, b.id]));
    const conns = connInput.map((c: { fromBlockId: number; toBlockId: number }) => ({
      diagramId: diagram.id,
      fromBlockId: blockMap[c.fromBlockId] ?? c.fromBlockId,
      toBlockId: blockMap[c.toBlockId] ?? c.toBlockId,
    }));
    await db.insert(rbdConnectionsTable).values(conns);
  }

  const finalDetail = await getDiagramDetail(diagram.id);
  res.status(201).json(finalDetail);
});

router.get("/rbd/:id", async (req, res) => {
  const detail = await getDiagramDetail(parseInt(req.params.id));
  if (!detail) return res.status(404).json({ message: "Not found" });
  res.json(detail);
});

router.put("/rbd/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, description, blocks, connections } = req.body;

  if (name || description) {
    await db.update(rbdDiagramsTable).set({ name, description, updatedAt: new Date() }).where(eq(rbdDiagramsTable.id, id));
  }

  if (blocks !== undefined) {
    await db.delete(rbdBlocksTable).where(eq(rbdBlocksTable.diagramId, id));
    await db.delete(rbdConnectionsTable).where(eq(rbdConnectionsTable.diagramId, id));
    if (blocks.length > 0) {
      const insertedBlocks = await db.insert(rbdBlocksTable).values(
        blocks.map((b: Record<string, unknown>) => ({ ...b, diagramId: id }))
      ).returning();

      if (connections?.length) {
        const conns = connections.map((c: { fromBlockId: number; toBlockId: number }) => ({
          diagramId: id,
          fromBlockId: insertedBlocks[c.fromBlockId]?.id ?? c.fromBlockId,
          toBlockId: insertedBlocks[c.toBlockId]?.id ?? c.toBlockId,
        }));
        await db.insert(rbdConnectionsTable).values(conns);
      }
    }
  }

  const detail = await getDiagramDetail(id);
  res.json(detail);
});

router.delete("/rbd/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(rbdDiagramsTable).where(eq(rbdDiagramsTable.id, id));
  res.status(204).send();
});

// ─── Granular block endpoints ─────────────────────────────────────────────────

router.post("/rbd/:id/blocks", async (req, res) => {
  const diagramId = parseInt(req.params.id);
  const b = req.body;
  const [block] = await db.insert(rbdBlocksTable).values({
    diagramId,
    name: b.name ?? "New Block",
    blockType: b.blockType ?? "component",
    reliability: b.reliability ?? 0.99,
    mttf: b.mttf ?? null,
    failureRate: b.failureRate ?? null,
    failureDistribution: b.failureDistribution ?? "exponential",
    weibullBeta: b.weibullBeta ?? null,
    weibullEta: b.weibullEta ?? null,
    mttr: b.mttr ?? null,
    repairDistribution: b.repairDistribution ?? "exponential",
    repairBeta: b.repairBeta ?? null,
    repairEta: b.repairEta ?? null,
    redundancyType: b.redundancyType ?? "none",
    kValue: b.kValue ?? null,
    nValue: b.nValue ?? null,
    standbyType: b.standbyType ?? null,
    standbyFailureRate: b.standbyFailureRate ?? null,
    switchDelay: b.switchDelay ?? 0,
    switchFailureProb: b.switchFailureProb ?? 0,
    positionX: b.positionX ?? 200,
    positionY: b.positionY ?? 200,
  }).returning();
  res.status(201).json(block);
});

router.patch("/rbd/:id/blocks/:blockId", async (req, res) => {
  const blockId = parseInt(req.params.blockId);
  const fields = [
    "name", "reliability", "mttf", "failureRate", "failureDistribution",
    "weibullBeta", "weibullEta", "mttr", "repairDistribution", "repairBeta", "repairEta",
    "redundancyType", "kValue", "nValue", "standbyType", "standbyFailureRate",
    "switchDelay", "switchFailureProb", "positionX", "positionY",
  ] as const;
  const updates: Record<string, unknown> = {};
  for (const f of fields) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [block] = await db.update(rbdBlocksTable).set(updates).where(eq(rbdBlocksTable.id, blockId)).returning();
  if (!block) return res.status(404).json({ error: "Block not found" });
  res.json(block);
});

router.delete("/rbd/:id/blocks/:blockId", async (req, res) => {
  const blockId = parseInt(req.params.blockId);
  await db.delete(rbdBlocksTable).where(eq(rbdBlocksTable.id, blockId));
  res.status(204).send();
});

// ─── Granular connection endpoints ────────────────────────────────────────────

router.post("/rbd/:id/connections", async (req, res) => {
  const diagramId = parseInt(req.params.id);
  const { fromBlockId, toBlockId } = req.body;
  if (!fromBlockId || !toBlockId) return res.status(400).json({ error: "fromBlockId and toBlockId required" });
  const [conn] = await db.insert(rbdConnectionsTable).values({ diagramId, fromBlockId, toBlockId }).returning();
  res.status(201).json(conn);
});

router.delete("/rbd/:id/connections/:connId", async (req, res) => {
  const connId = parseInt(req.params.connId);
  await db.delete(rbdConnectionsTable).where(eq(rbdConnectionsTable.id, connId));
  res.status(204).send();
});

// ─── Analytical compute (non-repairable) ──────────────────────────────────────
//
// Implements the analytical formulas from "Mathematical Foundations for RBDs"
// (Relyence 2026):
//   - Series:   R = ∏ Rᵢ
//   - Parallel: R = 1 - ∏(1 - Rᵢ)   (via path-set inclusion-exclusion)
//   - k-out-of-n: combinatorial sum over all working subsets (article p. 4)
//   - System MTTF: ∫₀^∞ R_system(t) dt  (numerical via trapezoidal rule)
// ─────────────────────────────────────────────────────────────────────────────

type CompBlock = {
  id: number; blockType: string; reliability: number;
  redundancyType?: string | null; kValue?: number | null; nValue?: number | null;
};

/** Combinatorial k-out-of-n reliability (article p. 4). */
function kOutOfNReliability(reliabilities: number[], k: number): number {
  const n = reliabilities.length;
  if (k <= 0) return 1;
  if (k > n) return 0;

  // Sum over subsets of size i ≥ k of [∏ R_j for j ∈ S × ∏ (1-R_j) for j ∉ S]
  let total = 0;
  const subsets = (function* gen(start: number, picked: number[]): Generator<number[]> {
    yield picked;
    for (let i = start; i < n; i++) yield* gen(i + 1, [...picked, i]);
  })(0, []);

  for (const S of subsets) {
    if (S.length < k) continue;
    const inS = new Set(S);
    let prod = 1;
    for (let j = 0; j < n; j++) {
      prod *= inS.has(j) ? reliabilities[j] : (1 - reliabilities[j]);
    }
    total += prod;
  }
  return Math.max(0, Math.min(1, total));
}

/** Effective reliability of a single block, accounting for k-out-of-n redundancy. */
function effectiveBlockReliability(b: CompBlock): number {
  if (b.redundancyType === "k-out-of-n" && b.kValue && b.nValue && b.nValue > 1) {
    // Treat as n identical components each with the block's stated reliability
    return kOutOfNReliability(Array(b.nValue).fill(b.reliability), b.kValue);
  }
  return b.reliability;
}

function computeSystemReliability(
  blocks: CompBlock[],
  connections: Array<{ fromBlockId: number; toBlockId: number }>,
): number {
  const componentBlocks = blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  if (componentBlocks.length === 0) return 1;

  // Use effective reliabilities so k-out-of-n blocks are properly handled
  const blockEffR = new Map<number, number>();
  for (const b of componentBlocks) blockEffR.set(b.id, effectiveBlockReliability(b));

  if (connections.length === 0) {
    return componentBlocks.reduce((prod, b) => prod * (blockEffR.get(b.id) ?? 1), 1);
  }

  const adjacency = new Map<number, number[]>();
  for (const b of blocks) adjacency.set(b.id, []);
  for (const c of connections) adjacency.get(c.fromBlockId)?.push(c.toBlockId);

  const sources = blocks.filter(b => b.blockType === "source");
  const sinks = blocks.filter(b => b.blockType === "sink");
  if (sources.length === 0 || sinks.length === 0) {
    return componentBlocks.reduce((prod, b) => prod * (blockEffR.get(b.id) ?? 1), 1);
  }

  const sinkIds = new Set(sinks.map(s => s.id));
  const componentIds = new Set(componentBlocks.map(b => b.id));
  const paths: number[][] = [];
  function dfs(cur: number, path: number[], visited: Set<number>) {
    if (sinkIds.has(cur)) { paths.push(path.filter(n => componentIds.has(n))); return; }
    for (const next of adjacency.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next); path.push(next);
        dfs(next, path, visited);
        path.pop(); visited.delete(next);
      }
    }
  }
  for (const src of sources) dfs(src.id, [], new Set([src.id]));

  if (paths.length === 0) return componentBlocks.reduce((p, b) => p * (blockEffR.get(b.id) ?? 1), 1);

  // Inclusion-exclusion over path sets — limited to ≤ 20 paths for performance
  if (paths.length > 20) {
    // Fallback: parallel-of-paths approximation (lower bound)
    const pathRs = paths.map(p => p.reduce((pr, id) => pr * (blockEffR.get(id) ?? 1), 1));
    return 1 - pathRs.reduce((pr, r) => pr * (1 - r), 1);
  }

  let systemR = 0;
  for (let i = 1; i < (1 << paths.length); i++) {
    const included = paths.filter((_, j) => (i >> j) & 1);
    const allIds = new Set(included.flat());
    let r = 1;
    for (const id of allIds) r *= (blockEffR.get(id) ?? 1);
    const sign = included.length % 2 === 0 ? -1 : 1;
    systemR += sign * r;
  }
  return Math.max(0, Math.min(1, systemR));
}

/** Block reliability at time t under its failure distribution. */
function blockReliabilityAtT(b: { reliability: number; mttf?: number | null; failureRate?: number | null; failureDistribution?: string | null; weibullBeta?: number | null; weibullEta?: number | null }, t: number): number {
  if (b.failureDistribution === "weibull" && b.weibullBeta && b.weibullEta) {
    return Math.exp(-Math.pow(t / b.weibullEta, b.weibullBeta));
  }
  // Exponential — derive rate from MTTF or failureRate
  let rate: number | null = null;
  if (b.mttf && b.mttf > 0) rate = 1 / b.mttf;
  else if (b.failureRate && b.failureRate > 0) rate = b.failureRate;
  if (rate !== null) return Math.exp(-rate * t);
  // No timing info — return the stated point reliability (time-independent)
  return b.reliability;
}

router.post("/rbd/:id/compute", async (req, res) => {
  const id = parseInt(req.params.id);
  const detail = await getDiagramDetail(id);
  if (!detail) return res.status(404).json({ message: "Not found" });

  const { blocks, connections } = detail;
  if (blocks.length === 0) {
    return res.json({
      method: "analytical",
      systemReliability: 0, systemMttf: 0, systemFailureRate: 0, systemAvailability: 0,
      reliabilityCurve: [], importanceRanking: [], weakestBlock: null,
    });
  }

  const componentBlocks = blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  const systemReliability = computeSystemReliability(blocks, connections);

  // Build the reliability curve using each block's failure distribution
  const meanMttf = componentBlocks.length > 0
    ? componentBlocks.reduce((s, b) => s + (b.mttf ?? (b.failureRate ? 1 / b.failureRate : 1000)), 0) / componentBlocks.length
    : 1000;
  const tMax = Math.max(meanMttf * 3, 100);
  const numPoints = 50;
  const timeSteps = Array.from({ length: numPoints }, (_, i) => (i + 1) * (tMax / numPoints));

  const reliabilityCurve = timeSteps.map(t => {
    const blocksAtT = blocks.map(b => ({ ...b, reliability: blockReliabilityAtT(b, t) }));
    const r = computeSystemReliability(blocksAtT, connections);
    return { time: parseFloat(t.toFixed(2)), reliability: parseFloat(r.toFixed(6)) };
  });

  // System MTTF via trapezoidal integration of R(t) — the article's exact formula (p. 17)
  let systemMttf = 0;
  let prevT = 0, prevR = 1;
  for (const pt of reliabilityCurve) {
    systemMttf += ((prevR + pt.reliability) / 2) * (pt.time - prevT);
    prevT = pt.time; prevR = pt.reliability;
  }

  // Birnbaum importance: ∂R_sys / ∂R_i = R_sys|R_i=1 - R_sys|R_i=0
  const importanceRanking = componentBlocks.map(b => {
    const withoutBlock = computeSystemReliability(
      blocks.map(bl => bl.id === b.id ? { ...bl, reliability: 0 } : bl), connections);
    const withBlock = computeSystemReliability(
      blocks.map(bl => bl.id === b.id ? { ...bl, reliability: 1 } : bl), connections);
    return { blockName: b.name, birnbaumImportance: parseFloat((withBlock - withoutBlock).toFixed(6)) };
  }).sort((a, b) => b.birnbaumImportance - a.birnbaumImportance);

  const weakestBlock = componentBlocks.reduce((w, b) => b.reliability < (w?.reliability ?? 1) ? b : w, componentBlocks[0] ?? null);

  const isRepairable = componentBlocks.some(b => b.mttr && b.mttr > 0);

  const result = {
    method: "analytical" as const,
    systemReliability: parseFloat(systemReliability.toFixed(6)),
    systemMttf: parseFloat(systemMttf.toFixed(2)),
    systemFailureRate: systemMttf > 0 ? parseFloat((1 / systemMttf).toFixed(8)) : 0,
    // For non-repairable systems A(t) = R(t). For repairable, the user should run Monte Carlo.
    systemAvailability: parseFloat(systemReliability.toFixed(6)),
    reliabilityCurve,
    weakestBlock: weakestBlock?.name ?? null,
    importanceRanking,
    isRepairable,
    suggestMonteCarlo: isRepairable,
  };

  await db.update(rbdDiagramsTable)
    .set({
      systemReliability: result.systemReliability,
      systemMttf: result.systemMttf,
      systemAvailability: result.systemAvailability,
      updatedAt: new Date(),
    })
    .where(eq(rbdDiagramsTable.id, id));

  res.json(result);
});

// ─── Monte Carlo simulation (delegates to py-engine) ──────────────────────────
//
// Computes proper Availability A(t), Hazard Rate h(t), Steady-State A∞,
// MTBF, MTTR, and Clopper-Pearson confidence bounds.
// ─────────────────────────────────────────────────────────────────────────────

const PY_ENGINE_URL = process.env.PY_ENGINE_URL || "http://localhost:8000";

router.post("/rbd/:id/monte-carlo", async (req, res) => {
  const id = parseInt(req.params.id);
  const detail = await getDiagramDetail(id);
  if (!detail) return res.status(404).json({ message: "Diagram not found" });

  const componentBlocks = detail.blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  if (componentBlocks.length === 0) return res.status(400).json({ error: "No component blocks to simulate" });

  const {
    timeHorizon, numIterations, confidenceLevel, numTimePoints, steadyStateFailures, seed,
  } = req.body as {
    timeHorizon?: number; numIterations?: number; confidenceLevel?: number;
    numTimePoints?: number; steadyStateFailures?: number; seed?: number;
  };

  const meanMttf = componentBlocks.reduce((s, b) => s + (b.mttf ?? (b.failureRate ? 1 / b.failureRate : 1000)), 0) / componentBlocks.length;

  const payload = {
    blocks: detail.blocks,
    connections: detail.connections.map(c => ({ fromBlockId: c.fromBlockId, toBlockId: c.toBlockId })),
    timeHorizon: timeHorizon ?? Math.max(meanMttf * 3, 100),
    numIterations: numIterations ?? 5000,
    confidenceLevel: confidenceLevel ?? 0.95,
    numTimePoints: numTimePoints ?? 50,
    steadyStateFailures: steadyStateFailures ?? 30,
    seed: seed ?? null,
  };

  try {
    const upstream = await fetch(`${PY_ENGINE_URL}/compute/rbd-monte-carlo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!upstream.ok) {
      const text = await upstream.text();
      console.error("py-engine error:", upstream.status, text);
      return res.status(502).json({ error: "Simulation engine error", detail: text });
    }
    const result = await upstream.json() as {
      finalAvailability?: { availability: number };
      finalReliability?: { reliability: number };
      systemMttf?: number;
      steadyStateAvailability?: number;
      systemMtbf?: number;
      systemMttr?: number;
    };

    await db.update(rbdDiagramsTable).set({
      systemAvailability: result.finalAvailability?.availability ?? null,
      systemReliability: result.finalReliability?.reliability ?? null,
      systemMttf: result.systemMttf ?? null,
      steadyStateAvailability: result.steadyStateAvailability ?? null,
      systemMtbf: result.systemMtbf ?? null,
      systemMttr: result.systemMttr ?? null,
      monteCarloRuns: payload.numIterations,
      confidenceLevel: payload.confidenceLevel,
      updatedAt: new Date(),
    }).where(eq(rbdDiagramsTable.id, id));

    res.json(result);
  } catch (err) {
    console.error("Monte Carlo error:", err);
    res.status(500).json({ error: "Failed to run Monte Carlo simulation" });
  }
});

export default router;
