import { useState, useMemo, useCallback } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  GitFork, Plus, Trash2, Calculator, AlertTriangle,
  ChevronRight, Layers, Circle as CircleIcon, RotateCcw,
} from "lucide-react";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar, type ToolArtifact } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FtaNode {
  id: string;
  name: string;
  type: "topEvent" | "intermediate" | "basic";
  gateType?: "AND" | "OR" | "KofN";
  k?: number;
  probability?: number;
  computedProb?: number;
  children: FtaNode[];
}

interface FtaResult {
  annotatedTree: FtaNode & { computedProb: number; children: any[] };
  topProbability: number;
  topReliability: number;
  minimalCutSets: string[][];
  importanceMeasures: Array<{
    id: string; name: string; probability: number; birnbaum: number; criticality: number;
  }>;
  basicEventCount: number;
}

// ─── Layout constants ─────────────────────────────────────────────────────────
const NODE_W = 132;
const NODE_H = 52;
const BASIC_R = 30;
const GATE_H = 26;
const GATE_GAP = 6;
const LEVEL_H = 190;
const LEAF_W = 172;
const PAD = 70;

// ─── Default tree (Washing Machine) ──────────────────────────────────────────
const DEFAULT_TREE: FtaNode = {
  id: "root",
  name: "Washer Failure",
  type: "topEvent",
  gateType: "OR",
  children: [
    {
      id: "drum",
      name: "Drum Subsystem",
      type: "intermediate",
      gateType: "AND",
      children: [
        { id: "motor",   name: "Motor Failure",    type: "basic", probability: 0.02, children: [] },
        { id: "bearing", name: "Bearing Seizure",  type: "basic", probability: 0.05, children: [] },
      ],
    },
    {
      id: "water",
      name: "Water System",
      type: "intermediate",
      gateType: "OR",
      children: [
        { id: "valve", name: "Inlet Valve Fault",   type: "basic", probability: 0.03, children: [] },
        { id: "pump",  name: "Drain Pump Failure",  type: "basic", probability: 0.04, children: [] },
      ],
    },
    { id: "pcb", name: "Control PCB Fault", type: "basic", probability: 0.01, children: [] },
  ],
};

// ─── Tree utilities ───────────────────────────────────────────────────────────
function uid(): string { return Math.random().toString(36).slice(2, 9); }

function fmtP(p: number): string {
  if (p === 0) return "0";
  if (p < 1e-4) return p.toExponential(2);
  return p.toFixed(4);
}

function subtreeW(node: FtaNode): number {
  if (!node.children.length) return LEAF_W;
  return Math.max(LEAF_W, node.children.reduce((s, c) => s + subtreeW(c), 0));
}

type PosMap = Map<string, { x: number; y: number }>;

function buildPos(node: FtaNode, sx: number, y: number, out: PosMap) {
  const sw = subtreeW(node);
  out.set(node.id, { x: sx + sw / 2, y });
  let cx = sx;
  for (const child of node.children) {
    buildPos(child, cx, y + LEVEL_H, out);
    cx += subtreeW(child);
  }
}

function treeDepth(node: FtaNode): number {
  if (!node.children.length) return 0;
  return 1 + Math.max(...node.children.map(treeDepth));
}

function flatNodes(node: FtaNode): FtaNode[] {
  return [node, ...node.children.flatMap(flatNodes)];
}

function findNode(root: FtaNode, id: string): FtaNode | null {
  if (root.id === id) return root;
  for (const c of root.children) { const f = findNode(c, id); if (f) return f; }
  return null;
}

function patchNode(root: FtaNode, id: string, p: Partial<FtaNode>): FtaNode {
  if (root.id === id) return { ...root, ...p };
  return { ...root, children: root.children.map(c => patchNode(c, id, p)) };
}

function appendChild(root: FtaNode, parentId: string, child: FtaNode): FtaNode {
  if (root.id === parentId) return { ...root, children: [...root.children, child] };
  return { ...root, children: root.children.map(c => appendChild(c, parentId, child)) };
}

function removeNode(root: FtaNode, id: string): FtaNode {
  return { ...root, children: root.children.filter(c => c.id !== id).map(c => removeNode(c, id)) };
}

function mergeProbs(node: FtaNode, ann: any): FtaNode {
  if (!ann) return node;
  return {
    ...node,
    computedProb: ann.computedProb,
    children: node.children.map(c => {
      const ac = ann.children?.find((a: any) => a.id === c.id);
      return mergeProbs(c, ac);
    }),
  };
}

function clearProbs(node: FtaNode): FtaNode {
  const { computedProb: _, ...rest } = node as any;
  return { ...rest, children: node.children.map(clearProbs) };
}

// ─── SVG: AND gate (D-arch, flat input bottom, curved output top) ─────────────
function AndGate({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} pointerEvents="none">
      <path d="M -17,14 L -17,-3 A 17,17 0 0 1 17,-3 L 17,14 Z"
        fill="hsl(207,85%,35%)" stroke="hsl(207,85%,22%)" strokeWidth="1.5" />
      <text y="6" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="white"
        fontFamily="ui-monospace,monospace" letterSpacing="0.5">AND</text>
    </g>
  );
}

// ─── SVG: OR gate (concave bottom, convex arch top) ───────────────────────────
function OrGate({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} pointerEvents="none">
      <path d="M -17,14 Q -9,-6 0,-14 Q 9,-6 17,14 Q 0,6 -17,14 Z"
        fill="#b45309" stroke="#92400e" strokeWidth="1.5" />
      <text y="6" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="white"
        fontFamily="ui-monospace,monospace" letterSpacing="0.5">OR</text>
    </g>
  );
}

// ─── SVG: KofN voting gate ────────────────────────────────────────────────────
function KofNGate({ cx, cy, k, n }: { cx: number; cy: number; k: number; n: number }) {
  return (
    <g transform={`translate(${cx},${cy})`} pointerEvents="none">
      <path d="M 0,-14 L 17,7 L -17,7 Z" fill="#065f46" stroke="#047857" strokeWidth="1.5" />
      <text y="3" textAnchor="middle" fontSize="9" fontWeight="800" fill="white"
        fontFamily="ui-monospace,monospace">{k}/{n}</text>
    </g>
  );
}

// ─── SVG: Probability badge color ─────────────────────────────────────────────
function probFill(p: number): string {
  if (p >= 0.1)  return "#ef4444";
  if (p >= 0.01) return "#f59e0b";
  return "#22c55e";
}

// ─── SVG: Basic event (circle) ────────────────────────────────────────────────
function BasicNode({ node, x, y, selected, onClick }: {
  node: FtaNode; x: number; y: number; selected: boolean; onClick: () => void;
}) {
  const hasQ = node.computedProb !== undefined;
  const name = node.name.length > 11 ? node.name.slice(0, 10) + "…" : node.name;
  return (
    <g onClick={onClick} style={{ cursor: "pointer" }}>
      {selected && (
        <circle cx={x} cy={y} r={BASIC_R + 6} fill="none"
          stroke="hsl(207,90%,60%)" strokeWidth="2" strokeDasharray="5 3" opacity="0.8" />
      )}
      <circle cx={x} cy={y} r={BASIC_R}
        fill={selected ? "hsl(207,80%,14%)" : "hsl(220,14%,11%)"}
        stroke={selected ? "hsl(207,90%,55%)" : "hsl(215,14%,32%)"}
        strokeWidth={selected ? 2.5 : 1.5} />
      <text x={x} y={y + (hasQ ? -5 : 4)} textAnchor="middle" fontSize="10"
        fontWeight="600" fill="white" fontFamily="system-ui,sans-serif">
        {name}
      </text>
      {hasQ && (
        <text x={x} y={y + 11} textAnchor="middle" fontSize="8.5"
          fill={probFill(node.computedProb!)} fontFamily="ui-monospace,monospace" fontWeight="700">
          Q={fmtP(node.computedProb!)}
        </text>
      )}
    </g>
  );
}

// ─── SVG: Rect node (top event / intermediate gate) ───────────────────────────
function RectNode({ node, x, y, selected, onClick }: {
  node: FtaNode; x: number; y: number; selected: boolean; onClick: () => void;
}) {
  const hasQ = node.computedProb !== undefined;
  const isTop = node.type === "topEvent";
  const name = node.name.length > 15 ? node.name.slice(0, 14) + "…" : node.name;
  const rx = x - NODE_W / 2, ry = y - NODE_H / 2;
  return (
    <g onClick={onClick} style={{ cursor: "pointer" }}>
      {selected && (
        <rect x={rx - 5} y={ry - 5} width={NODE_W + 10} height={NODE_H + 10} rx="10"
          fill="none" stroke="hsl(207,90%,60%)" strokeWidth="2" strokeDasharray="5 3" opacity="0.8" />
      )}
      <rect x={rx} y={ry} width={NODE_W} height={NODE_H} rx="7"
        fill={isTop ? "hsl(207,80%,13%)" : selected ? "hsl(207,70%,10%)" : "hsl(220,14%,10%)"}
        stroke={isTop ? "hsl(207,90%,48%)" : selected ? "hsl(207,90%,52%)" : "hsl(215,14%,28%)"}
        strokeWidth={isTop ? 2.5 : selected ? 2 : 1.5} />
      {isTop && (
        <rect x={rx + 3} y={ry + 3} width={NODE_W - 6} height={NODE_H - 6} rx="5"
          fill="none" stroke="hsl(207,80%,38%)" strokeWidth="1" opacity="0.45" />
      )}
      <text x={x} y={y + (hasQ ? -6 : 5)} textAnchor="middle" fontSize="11"
        fontWeight={isTop ? "700" : "600"} fill="white" fontFamily="system-ui,sans-serif">
        {name}
      </text>
      {hasQ && (
        <text x={x} y={y + 12} textAnchor="middle" fontSize="9"
          fill={probFill(node.computedProb!)} fontFamily="ui-monospace,monospace" fontWeight="700">
          Q={fmtP(node.computedProb!)}
        </text>
      )}
    </g>
  );
}

// ─── SVG: Recursive tree renderer ────────────────────────────────────────────
function TreeEdges({ node, pos }: { node: FtaNode; pos: PosMap }) {
  if (!node.children.length) return null;
  const { x: px, y: py } = pos.get(node.id)!;
  const parentBottom = py + NODE_H / 2;
  const gateCy = parentBottom + GATE_GAP + GATE_H / 2;
  const gateBottom = parentBottom + GATE_GAP + GATE_H;

  return (
    <>
      <line x1={px} y1={parentBottom} x2={px} y2={parentBottom + GATE_GAP}
        stroke="hsl(215,14%,36%)" strokeWidth="1.5" />
      {node.children.map(child => {
        const { x: cx, y: cy } = pos.get(child.id)!;
        const childTop = child.type === "basic" ? cy - BASIC_R : cy - NODE_H / 2;
        const ym = gateBottom + (childTop - gateBottom) * 0.4;
        return (
          <path key={`e-${node.id}-${child.id}`}
            d={`M ${px},${gateBottom} C ${px},${ym} ${cx},${ym} ${cx},${childTop}`}
            fill="none" stroke="hsl(215,14%,36%)" strokeWidth="1.5" />
        );
      })}
      {node.children.map(child => (
        <TreeEdges key={`te-${child.id}`} node={child} pos={pos} />
      ))}
    </>
  );
}

function TreeGates({ node, pos }: { node: FtaNode; pos: PosMap }) {
  if (!node.children.length) return null;
  const { x: px, y: py } = pos.get(node.id)!;
  const gateCy = py + NODE_H / 2 + GATE_GAP + GATE_H / 2;
  const gate = node.gateType ?? "OR";
  return (
    <>
      {gate === "AND"  && <AndGate  cx={px} cy={gateCy} />}
      {gate === "OR"   && <OrGate   cx={px} cy={gateCy} />}
      {gate === "KofN" && <KofNGate cx={px} cy={gateCy} k={node.k ?? 1} n={node.children.length} />}
      {node.children.map(child => (
        <TreeGates key={`tg-${child.id}`} node={child} pos={pos} />
      ))}
    </>
  );
}

function TreeNodes({ node, pos, selectedId, onSelect }: {
  node: FtaNode; pos: PosMap; selectedId: string; onSelect: (id: string) => void;
}) {
  const { x, y } = pos.get(node.id)!;
  const sel = selectedId === node.id;
  return (
    <>
      {node.type === "basic"
        ? <BasicNode node={node} x={x} y={y} selected={sel} onClick={() => onSelect(node.id)} />
        : <RectNode  node={node} x={x} y={y} selected={sel} onClick={() => onSelect(node.id)} />
      }
      {node.children.map(child => (
        <TreeNodes key={`tn-${child.id}`} node={child} pos={pos} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function FaultTreeAnalysis() {
  const { toast } = useToast();
  const [tree, setTree]         = useState<FtaNode>(DEFAULT_TREE);
  const [selectedId, setSelectedId] = useState<string>("root");
  const [result, setResult]     = useState<FtaResult | null>(null);
  const [loading, setLoading]   = useState(false);

  const selectedNode = useMemo(() => findNode(tree, selectedId), [tree, selectedId]);

  const posMap = useMemo<PosMap>(() => {
    const m: PosMap = new Map();
    buildPos(tree, PAD, PAD + NODE_H / 2, m);
    return m;
  }, [tree]);

  const svgW = Math.max(600, subtreeW(tree) + PAD * 2);
  const svgH = (treeDepth(tree) + 1) * LEVEL_H + PAD * 2;

  // ── Mutations ────────────────────────────────────────────────────────────
  const patch = useCallback((id: string, p: Partial<FtaNode>) => {
    setTree(t => patchNode(t, id, p));
    setResult(null);
  }, []);

  const handleAddEvent = useCallback(() => {
    if (!selectedNode) return;
    if (selectedNode.type === "basic") {
      // Promote to intermediate gate, keeping old name, add a child
      patch(selectedNode.id, {
        type: "intermediate",
        gateType: "OR",
        probability: undefined,
        children: [
          { id: uid(), name: "New Event", type: "basic", probability: 0.01, children: [] },
        ],
      });
      toast({ description: "Node promoted to intermediate gate with a child event." });
    } else {
      setTree(t => appendChild(t, selectedNode.id,
        { id: uid(), name: "New Event", type: "basic", probability: 0.01, children: [] }
      ));
      setResult(null);
    }
  }, [selectedNode, patch, toast]);

  const handleAddGate = useCallback(() => {
    if (!selectedNode || selectedNode.type === "basic") return;
    setTree(t => appendChild(t, selectedNode.id, {
      id: uid(),
      name: "New Gate",
      type: "intermediate",
      gateType: "OR",
      children: [
        { id: uid(), name: "Event A", type: "basic", probability: 0.01, children: [] },
        { id: uid(), name: "Event B", type: "basic", probability: 0.01, children: [] },
      ],
    }));
    setResult(null);
  }, [selectedNode]);

  const handleDelete = useCallback(() => {
    if (!selectedNode || selectedNode.id === "root") {
      toast({ title: "Cannot delete", description: "The top event cannot be removed.", variant: "destructive" });
      return;
    }
    setTree(t => removeNode(t, selectedNode.id));
    setSelectedId("root");
    setResult(null);
  }, [selectedNode, toast]);

  const handleReset = useCallback(() => {
    setTree(DEFAULT_TREE);
    setSelectedId("root");
    setResult(null);
  }, []);

  // ── Calculate ────────────────────────────────────────────────────────────
  const handleCalculate = async () => {
    const leaves = flatNodes(tree).filter(n => n.type === "basic" || !n.children.length);
    for (const ev of leaves) {
      const p = ev.probability;
      if (p === undefined || isNaN(Number(p)) || p < 0 || p > 1) {
        toast({
          title: "Invalid probability",
          description: `"${ev.name}" needs a probability between 0 and 1.`,
          variant: "destructive",
        });
        return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/fta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tree }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message);
      }
      const data: FtaResult = await res.json();
      setResult(data);
      setTree(t => mergeProbs(t, data.annotatedTree));
      toast({ description: `Top-event probability: Q = ${fmtP(data.topProbability)}` });
    } catch (e: any) {
      toast({ title: "Calculation failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const probCls = (p: number) =>
    p >= 0.1 ? "text-red-400" : p >= 0.01 ? "text-amber-400" : "text-emerald-400";

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <Layout>
      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/fta" />

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <GitFork className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Fault Tree Analysis</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §II.B.1</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">
              Build a top-down failure tree — AND/OR gates, multi-level, with computed Q at every node
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ToolArtifactToolbar
              toolType="fta"
              toolLabel="FTA"
              suggestedName={tree.name}
              getCurrentSnapshot={() => ({
                config: { tree },
                results: result as unknown as Record<string, unknown> | null,
              })}
              onLoad={(art: ToolArtifact) => {
                const cfg = art.config as { tree?: FtaNode };
                if (cfg.tree) setTree(cfg.tree);
                setResult((art.results as unknown as FtaResult | null) ?? null);
                setSelectedId(cfg.tree?.id ?? "root");
              }}
            />
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset
            </Button>
            <Button onClick={handleCalculate} disabled={loading} size="lg">
              <Calculator className="w-4 h-4 mr-2" />
              {loading ? "Calculating…" : "Calculate FTA"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_292px] gap-4">

          {/* ── SVG Tree Canvas ─────────────────────────────────────────── */}
          <div className="space-y-2">
            {/* Toolbar */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" variant="outline" onClick={handleAddEvent}
                disabled={!selectedNode}
                title="Add a basic event child to the selected node">
                <CircleIcon className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                Add Basic Event
              </Button>
              <Button size="sm" variant="outline" onClick={handleAddGate}
                disabled={!selectedNode || selectedNode.type === "basic"}
                title="Add an intermediate gate with two child events">
                <Layers className="w-3.5 h-3.5 mr-1.5 text-primary" />
                Add Gate
              </Button>
              <Button size="sm" variant="outline" onClick={handleDelete}
                disabled={!selectedNode || selectedNode.id === "root"}
                className="text-destructive hover:text-destructive border-destructive/30 hover:border-destructive/60">
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Delete Node
              </Button>
              <div className="ml-auto hidden sm:flex items-center gap-4 text-xs text-muted-foreground font-mono">
                <span className="flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-7 h-4 rounded-sm text-[8px] font-bold text-white" style={{background:"hsl(207,85%,35%)"}}>AND</span>
                  all inputs fail
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center w-6 h-4 rounded-sm text-[8px] font-bold text-white" style={{background:"#b45309"}}>OR</span>
                  any input fails
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-4 h-4 rounded-full border border-muted-foreground/50 bg-[hsl(220,14%,11%)]" />
                  basic event
                </span>
              </div>
            </div>

            {/* Canvas */}
            <Card className="border-border/50 overflow-auto" style={{ background: "hsl(220,14%,6%)" }}>
              <svg width={svgW} height={svgH} style={{ display: "block", minWidth: "100%" }}>
                <g><TreeEdges node={tree} pos={posMap} /></g>
                <g><TreeGates node={tree} pos={posMap} /></g>
                <g><TreeNodes node={tree} pos={posMap} selectedId={selectedId} onSelect={setSelectedId} /></g>
              </svg>
            </Card>

            {selectedNode && (
              <p className="text-xs text-muted-foreground font-mono text-center">
                Selected: <strong className="text-foreground">{selectedNode.name}</strong>
                {" · "}Click any node to select it · Use toolbar to add children or delete
              </p>
            )}
          </div>

          {/* ── Right Panel: Node Editor ─────────────────────────────────── */}
          <div className="space-y-3">
            {selectedNode ? (
              <Card className="p-4 border-border/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <ChevronRight className="w-4 h-4 text-primary" />
                    Node Properties
                  </h3>
                  <Badge variant="secondary" className="text-xs font-mono capitalize">
                    {selectedNode.type === "topEvent" ? "top event" : selectedNode.type}
                  </Badge>
                </div>

                {/* Name */}
                <div>
                  <Label className="text-xs text-muted-foreground">Name</Label>
                  <Input className="mt-1.5 text-sm font-mono h-8"
                    value={selectedNode.name}
                    onChange={e => patch(selectedNode.id, { name: e.target.value })} />
                </div>

                {/* Type toggle (not for root) */}
                {selectedNode.id !== "root" && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Node Type</Label>
                    <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                      {(["basic", "intermediate"] as const).map(t => (
                        <button key={t} onClick={() => {
                          if (t === "basic") {
                            patch(selectedNode.id, {
                              type: "basic", gateType: undefined,
                              children: [], probability: selectedNode.probability ?? 0.01,
                            });
                          } else {
                            patch(selectedNode.id, {
                              type: "intermediate", gateType: selectedNode.gateType ?? "OR",
                              probability: undefined,
                              children: selectedNode.children.length
                                ? selectedNode.children
                                : [{ id: uid(), name: "Event A", type: "basic" as const, probability: 0.01, children: [] }],
                            });
                          }
                        }}
                          className={cn(
                            "text-xs py-2 px-2 rounded border transition-all",
                            selectedNode.type === t
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border/50 text-muted-foreground hover:border-border",
                          )}>
                          {t === "basic" ? "⬤ Basic Event" : "⬛ Gate"}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gate type (for non-basic) */}
                {selectedNode.type !== "basic" && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Gate Logic</Label>
                    <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                      {(["AND", "OR", "KofN"] as const).map(g => (
                        <button key={g} onClick={() => patch(selectedNode.id, { gateType: g })}
                          className={cn(
                            "text-xs py-2 px-1 rounded border transition-all font-mono font-semibold",
                            selectedNode.gateType === g
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border/50 text-muted-foreground hover:border-border",
                          )}>
                          {g}
                        </button>
                      ))}
                    </div>
                    {selectedNode.gateType === "KofN" && (
                      <div className="mt-2">
                        <Label className="text-xs text-muted-foreground">
                          k (min failures needed)
                        </Label>
                        <div className="flex items-center gap-2 mt-1">
                          <Input type="number" min={1} max={Math.max(1, selectedNode.children.length)}
                            className="w-20 text-sm font-mono h-8"
                            value={selectedNode.k ?? 1}
                            onChange={e => patch(selectedNode.id, { k: Math.max(1, parseInt(e.target.value) || 1) })} />
                          <span className="text-xs text-muted-foreground font-mono">
                            of {selectedNode.children.length}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className={cn("mt-2 text-xs p-2.5 rounded border border-border/40 bg-secondary/20 text-muted-foreground")}>
                      {selectedNode.gateType === "AND"
                        ? <><span className="text-blue-400 font-semibold">AND:</span> ALL child events must fail for this gate to trigger</>
                        : selectedNode.gateType === "KofN"
                        ? <><span className="text-emerald-400 font-semibold">k-of-n:</span> At least k of {selectedNode.children.length} child events must fail</>
                        : <><span className="text-amber-400 font-semibold">OR:</span> ANY one child event failing triggers this gate</>
                      }
                    </div>
                  </div>
                )}

                {/* Probability (basic events) */}
                {selectedNode.type === "basic" && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Failure Probability (0–1)</Label>
                    <Input type="number" step="0.001" min={0} max={1}
                      className="mt-1.5 text-sm font-mono h-8"
                      value={selectedNode.probability ?? ""}
                      placeholder="e.g. 0.02"
                      onChange={e => patch(selectedNode.id, { probability: parseFloat(e.target.value) })} />
                    <p className="text-xs text-muted-foreground mt-1 font-mono">
                      {selectedNode.probability !== undefined && !isNaN(selectedNode.probability)
                        ? `= ${(selectedNode.probability * 100).toFixed(2)}% failure rate`
                        : "Enter value between 0 and 1"}
                    </p>
                  </div>
                )}

                {/* Computed result */}
                {selectedNode.computedProb !== undefined && (
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                    <div className="text-xs text-muted-foreground font-mono mb-1">Computed Probability</div>
                    <div className={cn("text-2xl font-bold font-mono", probCls(selectedNode.computedProb))}>
                      Q = {fmtP(selectedNode.computedProb)}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      = {(selectedNode.computedProb * 100).toFixed(3)}%
                    </div>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-4 border-border/50 border-dashed text-center text-muted-foreground text-sm min-h-[120px] flex items-center justify-center">
                Click a node in the tree to edit its properties
              </Card>
            )}

            {/* Legend card */}
            <Card className="p-3 border-border/50 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Legend</p>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-5 rounded border-2 shrink-0"
                    style={{ borderColor: "hsl(207,90%,48%)", background: "hsl(207,80%,13%)" }} />
                  <span>Top event / Intermediate gate</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full border-2 shrink-0"
                    style={{ borderColor: "hsl(215,14%,32%)", background: "hsl(220,14%,11%)" }} />
                  <span>Basic event (leaf failure)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-4 rounded shrink-0"
                    style={{ background: "hsl(207,85%,35%)" }} />
                  <span>AND — all inputs must fail</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-4 rounded shrink-0" style={{ background: "#b45309" }} />
                  <span>OR — any input causes failure</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="flex gap-0.5 shrink-0">
                    <div className="w-2 h-4 rounded-sm bg-emerald-500" />
                    <div className="w-2 h-4 rounded-sm bg-amber-500" />
                    <div className="w-2 h-4 rounded-sm bg-red-500" />
                  </div>
                  <span>Q colour: green/amber/red risk</span>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* ── Results section ──────────────────────────────────────────────── */}
        {result && (
          <div className="pt-2 border-t border-border/50 space-y-4">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-primary" />
              Analysis Results
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

              {/* Top event */}
              <Card className="p-5 border-border/50">
                <h3 className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wide">Top Event</h3>
                <div className="text-center py-3 rounded-xl bg-secondary/30 mb-4">
                  <div className="text-xs font-mono text-muted-foreground mb-1">{tree.name}</div>
                  <div className={cn("text-4xl font-bold font-mono", probCls(result.topProbability))}>
                    {(result.topProbability * 100).toFixed(3)}%
                  </div>
                  <div className="text-xs text-muted-foreground font-mono mt-1">Q = {fmtP(result.topProbability)}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-secondary/20 border border-border/40">
                    <div className="text-muted-foreground font-mono mb-0.5">Reliability</div>
                    <div className="font-bold font-mono text-emerald-400">
                      {((1 - result.topProbability) * 100).toFixed(4)}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-secondary/20 border border-border/40">
                    <div className="text-muted-foreground font-mono mb-0.5">Basic Events</div>
                    <div className="font-bold font-mono">{result.basicEventCount}</div>
                  </div>
                </div>
              </Card>

              {/* Minimal cut sets */}
              <Card className="p-5 border-border/50">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                  Minimal Cut Sets ({result.minimalCutSets.length})
                </h3>
                <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {result.minimalCutSets.map((mcs, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded bg-secondary/20 border border-border/30">
                      <span className="text-xs font-mono text-muted-foreground shrink-0 pt-0.5 w-9">MCS{i + 1}</span>
                      <div className="flex flex-wrap gap-1">
                        {mcs.map(ev => (
                          <span key={ev}
                            className="px-1.5 py-0.5 rounded-full bg-amber-900/30 text-amber-300 text-xs font-mono">
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Importance */}
              <Card className="p-5 border-border/50">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                  Birnbaum Importance
                </h3>
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {result.importanceMeasures.map((im, i) => (
                    <div key={im.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="truncate flex-1 font-medium">
                          <span className="text-muted-foreground mr-1.5">#{i + 1}</span>{im.name}
                        </span>
                        <span className={cn("font-mono font-bold ml-2 shrink-0", probCls(im.criticality))}>
                          {im.criticality.toFixed(3)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, im.criticality * 100 * 2)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
