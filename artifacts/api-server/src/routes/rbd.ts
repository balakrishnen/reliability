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
  const { name, blockType, reliability, mttf, failureRate, redundancyType, kValue, positionX, positionY } = req.body;
  const [block] = await db.insert(rbdBlocksTable).values({
    diagramId,
    name: name ?? "New Block",
    blockType: blockType ?? "component",
    reliability: reliability ?? 0.99,
    mttf: mttf ?? null,
    failureRate: failureRate ?? null,
    redundancyType: redundancyType ?? "none",
    kValue: kValue ?? null,
    positionX: positionX ?? 200,
    positionY: positionY ?? 200,
  }).returning();
  res.status(201).json(block);
});

router.patch("/rbd/:id/blocks/:blockId", async (req, res) => {
  const blockId = parseInt(req.params.blockId);
  const { name, reliability, mttf, failureRate, redundancyType, kValue, positionX, positionY } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (reliability !== undefined) updates.reliability = reliability;
  if (mttf !== undefined) updates.mttf = mttf;
  if (failureRate !== undefined) updates.failureRate = failureRate;
  if (redundancyType !== undefined) updates.redundancyType = redundancyType;
  if (kValue !== undefined) updates.kValue = kValue;
  if (positionX !== undefined) updates.positionX = positionX;
  if (positionY !== undefined) updates.positionY = positionY;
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

router.post("/rbd/:id/compute", async (req, res) => {
  const id = parseInt(req.params.id);
  const detail = await getDiagramDetail(id);
  if (!detail) return res.status(404).json({ message: "Not found" });

  const { blocks, connections } = detail;
  if (blocks.length === 0) {
    return res.json({
      systemReliability: 0, systemMttf: 0, systemFailureRate: 0, systemAvailability: 0,
      reliabilityCurve: [], importanceRanking: [], weakestBlock: null,
    });
  }

  const componentBlocks = blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  const systemReliability = computeSystemReliability(blocks, connections);

  const timeSteps = Array.from({ length: 50 }, (_, i) => (i + 1) * 100);
  const reliabilityCurve = timeSteps.map(t => {
    const blocksAtT = blocks.map(b => ({
      ...b,
      reliability: Math.exp(-t / Math.max(1, b.mttf ?? 1000)),
    }));
    const r = computeSystemReliability(blocksAtT, connections);
    return { time: t, reliability: r, failureRate: r > 0 ? (1 - r) / t : 0 };
  });

  const importanceRanking = componentBlocks.map(b => {
    const withoutBlock = computeSystemReliability(
      blocks.map(bl => bl.id === b.id ? { ...bl, reliability: 0 } : bl),
      connections
    );
    const withBlock = computeSystemReliability(
      blocks.map(bl => bl.id === b.id ? { ...bl, reliability: 1 } : bl),
      connections
    );
    return {
      blockName: b.name,
      birnbaumImportance: parseFloat((withBlock - withoutBlock).toFixed(6)),
    };
  }).sort((a, b) => b.birnbaumImportance - a.birnbaumImportance);

  const systemMttf = componentBlocks.length > 0
    ? componentBlocks.reduce((s, b) => s + (b.mttf ?? (b.failureRate ? 1 / b.failureRate : 1000)), 0) / componentBlocks.length
    : 1000;

  const weakestBlock = componentBlocks.reduce((w, b) => b.reliability < (w?.reliability ?? 1) ? b : w, componentBlocks[0] ?? null);

  const result = {
    systemReliability: parseFloat(systemReliability.toFixed(6)),
    systemMttf: parseFloat(systemMttf.toFixed(2)),
    systemFailureRate: systemMttf > 0 ? parseFloat((1 / systemMttf).toFixed(8)) : 0,
    systemAvailability: parseFloat(systemReliability.toFixed(6)),
    reliabilityCurve,
    weakestBlock: weakestBlock?.name ?? null,
    importanceRanking,
  };

  await db.update(rbdDiagramsTable)
    .set({ systemReliability: result.systemReliability, systemMttf: result.systemMttf, updatedAt: new Date() })
    .where(eq(rbdDiagramsTable.id, id));

  res.json(result);
});

function computeSystemReliability(blocks: Array<{ id: number; blockType: string; reliability: number; redundancyType?: string | null; kValue?: number | null; nValue?: number | null }>, connections: Array<{ fromBlockId: number; toBlockId: number }>): number {
  const componentBlocks = blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  if (componentBlocks.length === 0) return 1;

  if (connections.length === 0) {
    return componentBlocks.reduce((prod, b) => prod * b.reliability, 1);
  }

  const adjacency: Map<number, number[]> = new Map();
  for (const b of blocks) adjacency.set(b.id, []);
  for (const c of connections) {
    adjacency.get(c.fromBlockId)?.push(c.toBlockId);
  }

  const sources = blocks.filter(b => b.blockType === "source");
  const sinks = blocks.filter(b => b.blockType === "sink");

  if (sources.length === 0 || sinks.length === 0) {
    return componentBlocks.reduce((prod, b) => prod * b.reliability, 1);
  }

  const blockMap = new Map(blocks.map(b => [b.id, b]));
  function pathReliability(path: number[]): number {
    return path.slice(1, -1).reduce((prod, id) => {
      const b = blockMap.get(id);
      return prod * (b?.reliability ?? 1);
    }, 1);
  }

  const paths: number[][] = [];
  const sinkIds = new Set(sinks.map(s => s.id));

  function dfs(current: number, path: number[], visited: Set<number>) {
    if (sinkIds.has(current)) { paths.push([...path]); return; }
    for (const next of adjacency.get(current) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        path.push(next);
        dfs(next, path, visited);
        path.pop();
        visited.delete(next);
      }
    }
  }

  for (const src of sources) {
    dfs(src.id, [src.id], new Set([src.id]));
  }

  if (paths.length === 0) return componentBlocks.reduce((p, b) => p * b.reliability, 1);

  let systemR = 0;
  for (let i = 0; i < Math.pow(2, paths.length); i++) {
    const included = paths.filter((_, j) => (i >> j) & 1);
    if (included.length === 0) continue;
    const allIds = new Set(included.flat());
    const r = blocks.filter(b => allIds.has(b.id) && b.blockType !== "source" && b.blockType !== "sink")
      .reduce((p, b) => p * b.reliability, 1);
    const sign = included.length % 2 === 0 ? -1 : 1;
    systemR += sign * r;
  }

  return Math.max(0, Math.min(1, systemR));
}

export default router;
