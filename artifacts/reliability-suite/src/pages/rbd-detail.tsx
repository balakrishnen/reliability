import { useState, useCallback, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { useGetRbdDiagram } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant,
  Controls, MiniMap, addEdge, useNodesState, useEdgesState, useReactFlow,
  Handle, Position, Panel,
  type Node, type Edge, type Connection, type OnConnect,
  type NodeProps, type NodeTypes, type NodeChange, type EdgeChange,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, LineChart, Line,
} from "recharts";
import { Calculator, Plus, ArrowLeft, LayoutGrid, Trash2, RefreshCw, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RbdBlock {
  id: number;
  diagramId: number;
  name: string;
  blockType: string;
  reliability: number;
  failureRate?: number | null;
  mttf?: number | null;
  failureDistribution?: string | null;
  weibullBeta?: number | null;
  weibullEta?: number | null;
  mttr?: number | null;
  repairDistribution?: string | null;
  redundancyType?: string | null;
  kValue?: number | null;
  nValue?: number | null;
  standbyType?: string | null;
  standbyFailureRate?: number | null;
  positionX: number;
  positionY: number;
}

interface RbdConnection {
  id: number;
  diagramId: number;
  fromBlockId: number;
  toBlockId: number;
}

interface ComputeResult {
  method: "analytical";
  systemReliability: number;
  systemMttf: number;
  systemFailureRate: number;
  systemAvailability: number;
  reliabilityCurve: { time: number; reliability: number }[];
  importanceRanking: { blockName: string; birnbaumImportance: number }[];
  weakestBlock: string | null;
  isRepairable?: boolean;
  suggestMonteCarlo?: boolean;
}

interface MonteCarloResult {
  method: "monte_carlo";
  numIterations: number;
  timeHorizon: number;
  confidenceLevel: number;
  isRepairable: boolean;
  numPaths: number;
  availabilityCurve: { time: number; availability: number; availabilityLower: number; availabilityUpper: number }[];
  reliabilityCurve: { time: number; reliability: number; reliabilityLower: number; reliabilityUpper: number }[];
  hazardCurve: { time: number; hazard: number }[];
  systemMttf: number;
  steadyStateAvailability: number | null;
  systemMtbf: number | null;
  systemMttr: number | null;
  importanceRanking: { blockId: number; blockName: string; failureContribution: number; relativeImportance: number }[];
  weakestBlock: string | null;
  finalAvailability: { time: number; availability: number; availabilityLower: number; availabilityUpper: number } | null;
  finalReliability: { time: number; reliability: number; reliabilityLower: number; reliabilityUpper: number } | null;
}

type NodeData = {
  label: string;
  reliability: number;
  mttf?: number | null;
  mttr?: number | null;
  failureDistribution?: string | null;
  weibullBeta?: number | null;
  weibullEta?: number | null;
  redundancyType?: string | null;
  kValue?: number | null;
  nValue?: number | null;
  standbyType?: string | null;
  standbyFailureRate?: number | null;
  blockType: string;
  dbId: number;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "JetBrains Mono",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" };

function getReliabilityColor(r: number): string {
  if (r >= 0.99) return "#22c55e";
  if (r >= 0.95) return "#06b6d4";
  if (r >= 0.90) return "#f59e0b";
  return "#ef4444";
}

function blocksToNodes(blocks: RbdBlock[]): Node<NodeData>[] {
  return blocks.map(b => ({
    id: String(b.id),
    type: b.blockType === "source" ? "sourceNode" : b.blockType === "sink" ? "sinkNode" : "componentNode",
    position: { x: b.positionX ?? 100, y: b.positionY ?? 150 },
    data: {
      label: b.name, reliability: b.reliability, mttf: b.mttf, mttr: b.mttr,
      failureDistribution: b.failureDistribution, weibullBeta: b.weibullBeta, weibullEta: b.weibullEta,
      redundancyType: b.redundancyType, kValue: b.kValue, nValue: b.nValue,
      standbyType: b.standbyType, standbyFailureRate: b.standbyFailureRate,
      blockType: b.blockType, dbId: b.id,
    },
    deletable: b.blockType === "component",
    selectable: b.blockType === "component",
  }));
}

function connectionsToEdges(connections: RbdConnection[]): Edge[] {
  return connections.map(c => ({
    id: String(c.id),
    source: String(c.fromBlockId),
    target: String(c.toBlockId),
    animated: true,
    style: { stroke: "#3b82f6", strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "#3b82f6" },
  }));
}

function getLayoutedNodes(nodes: Node[], edges: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", ranksep: 120, nodesep: 70 });
  nodes.forEach(n => {
    const w = n.type === "sourceNode" || n.type === "sinkNode" ? 64 : 168;
    const h = n.type === "sourceNode" || n.type === "sinkNode" ? 64 : 72;
    g.setNode(n.id, { width: w, height: h });
  });
  edges.forEach(e => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return nodes.map(n => {
    const pos = g.node(n.id);
    const w = n.type === "sourceNode" || n.type === "sinkNode" ? 64 : 168;
    const h = n.type === "sourceNode" || n.type === "sinkNode" ? 64 : 72;
    return { ...n, position: { x: pos.x - w / 2, y: pos.y - h / 2 } };
  });
}

// ─── Custom Nodes ─────────────────────────────────────────────────────────────

function ComponentNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  const r = d.reliability ?? 0.95;
  const color = getReliabilityColor(r);
  const isRepairable = d.mttr != null && d.mttr > 0;
  const isWeibull = d.failureDistribution === "weibull";
  const redType = d.redundancyType;
  const isStandby = redType === "standby";
  const isKofN = redType === "k-out-of-n";
  const k = d.kValue ?? 1;
  const n = d.nValue ?? 1;
  return (
    <div className={cn(
      "w-42 min-w-[168px] rounded-lg border-2 bg-card shadow-md select-none transition-shadow relative",
      selected ? "border-blue-500 shadow-blue-500/25 shadow-lg" : "border-border hover:border-border/80"
    )}>
      <Handle type="target" position={Position.Left} style={{ width: 10, height: 10, backgroundColor: "#3b82f6", border: "2px solid #1d4ed8" }} />
      {/* Top badges — show topology at a glance */}
      {(isRepairable || isWeibull || isKofN || isStandby) && (
        <div className="absolute -top-2 left-1.5 right-1.5 flex flex-wrap gap-1 justify-center pointer-events-none">
          {isRepairable && (
            <span className="text-[8px] font-mono font-bold px-1 py-0.5 rounded bg-emerald-500 text-white shadow-sm" title={`Repairable · MTTR ${d.mttr}h`}>R</span>
          )}
          {isWeibull && (
            <span className="text-[8px] font-mono font-bold px-1 py-0.5 rounded bg-amber-500 text-white shadow-sm" title={`Weibull β=${d.weibullBeta ?? "?"} η=${d.weibullEta ?? "?"}`}>W</span>
          )}
          {(isKofN || isStandby) && (
            <span className="text-[8px] font-mono font-bold px-1 py-0.5 rounded bg-sky-500 text-white shadow-sm" title={isStandby ? `${d.standbyType ?? "hot"} standby ${k}/${n}` : `${k}-out-of-${n}`}>
              {isStandby ? `↻${k}/${n}` : `${k}/${n}`}
            </span>
          )}
        </div>
      )}
      <div className="px-3 pt-2.5 pb-1">
        <p className="text-xs font-semibold truncate text-center leading-tight">{d.label}</p>
        <p className="text-[11px] font-mono text-center mt-1" style={{ color }}>R = {r.toFixed(4)}</p>
        {d.mttf ? <p className="text-[10px] font-mono text-center text-muted-foreground">{Number(d.mttf).toLocaleString()} h MTTF</p> : null}
      </div>
      <div className="mx-2.5 mb-2.5 h-1.5 rounded-full bg-muted/60 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${r * 100}%`, backgroundColor: color }} />
      </div>
      <Handle type="source" position={Position.Right} style={{ width: 10, height: 10, backgroundColor: "#3b82f6", border: "2px solid #1d4ed8" }} />
    </div>
  );
}

function SourceNode(_: NodeProps) {
  return (
    <div className="w-16 h-16 rounded-full bg-blue-600 border-2 border-blue-400 flex items-center justify-center shadow-md shadow-blue-500/30 select-none">
      <span className="text-white text-xs font-bold font-mono">IN</span>
      <Handle type="source" position={Position.Right} style={{ width: 10, height: 10, backgroundColor: "#60a5fa", border: "2px solid #3b82f6" }} />
    </div>
  );
}

function SinkNode(_: NodeProps) {
  return (
    <div className="w-16 h-16 rounded-full bg-slate-700 border-2 border-slate-500 flex items-center justify-center shadow-md select-none">
      <Handle type="target" position={Position.Left} style={{ width: 10, height: 10, backgroundColor: "#94a3b8", border: "2px solid #64748b" }} />
      <span className="text-white text-xs font-bold font-mono">OUT</span>
    </div>
  );
}

const nodeTypes: NodeTypes = {
  componentNode: ComponentNode,
  sourceNode: SourceNode,
  sinkNode: SinkNode,
};

// ─── Properties Panel ─────────────────────────────────────────────────────────

type PanelChanges = Partial<NodeData> & {
  reliability?: number;
  mttf?: number | null;
  mttr?: number | null;
  failureDistribution?: string | null;
  weibullBeta?: number | null;
  weibullEta?: number | null;
  redundancyType?: string | null;
  kValue?: number | null;
  nValue?: number | null;
  standbyType?: string | null;
  standbyFailureRate?: number | null;
};

function PropertiesPanel({
  node,
  onUpdate,
  onDelete,
}: {
  node: Node<NodeData> | null;
  onUpdate: (id: string, changes: PanelChanges) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [r, setR] = useState("0.99");
  const [mttf, setMttf] = useState("");
  const [mttr, setMttr] = useState("");
  const [failureDist, setFailureDist] = useState("exponential");
  const [beta, setBeta] = useState("");
  const [eta, setEta] = useState("");
  const [redundancy, setRedundancy] = useState("none");
  const [kVal, setKVal] = useState("");
  const [nVal, setNVal] = useState("");
  const [standbyType, setStandbyType] = useState("hot");
  const [standbyRate, setStandbyRate] = useState("");

  useEffect(() => {
    if (node?.data) {
      const d = node.data;
      setName(String(d.label ?? ""));
      setR(String(d.reliability ?? 0.99));
      setMttf(d.mttf ? String(d.mttf) : "");
      setMttr(d.mttr ? String(d.mttr) : "");
      setFailureDist(String(d.failureDistribution ?? "exponential"));
      setBeta(d.weibullBeta ? String(d.weibullBeta) : "");
      setEta(d.weibullEta ? String(d.weibullEta) : "");
      setRedundancy(String(d.redundancyType ?? "none"));
      setKVal(d.kValue ? String(d.kValue) : "");
      setNVal(d.nValue ? String(d.nValue) : "");
      setStandbyType(String(d.standbyType ?? "hot"));
      setStandbyRate(d.standbyFailureRate ? String(d.standbyFailureRate) : "");
    }
  }, [node?.id]);

  if (!node || (node.data as NodeData).blockType !== "component") return null;

  const rNum = parseFloat(r) || 0;
  const color = getReliabilityColor(rNum);
  const isStandby = redundancy === "standby";
  const isKofN = redundancy === "k-out-of-n" || redundancy === "standby";

  const commitR = () => {
    const v = Math.max(0, Math.min(1, parseFloat(r) || 0));
    setR(String(v));
    onUpdate(node.id, { reliability: v });
  };
  const numOrNull = (s: string) => (s.trim() ? (parseFloat(s) || null) : null);
  const intOrNull = (s: string) => (s.trim() ? (parseInt(s) || null) : null);

  const inputBase = "w-full text-xs px-2 py-1.5 rounded-md border border-border bg-muted/30 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500";
  const labelBase = "text-[10px] text-muted-foreground font-mono uppercase tracking-wider";
  const sectionLabel = "text-[10px] font-semibold uppercase tracking-widest text-blue-500 border-b border-blue-500/20 pb-1 mb-2";

  return (
    <div className="absolute top-4 right-4 z-10 w-72 rounded-xl border border-border bg-card/95 backdrop-blur shadow-xl flex flex-col" style={{ maxHeight: "calc(100% - 2rem)" }}>
      <div className="flex items-center justify-between p-3 border-b border-border">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Block Properties</p>
        <button onClick={() => onDelete(node.id)} className="p-1 rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors" title="Delete block">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="overflow-y-auto p-3 space-y-3">
        {/* Identity */}
        <div className="space-y-1.5">
          <label className={labelBase}>Name</label>
          <input
            className={inputBase}
            value={name}
            onChange={e => setName(e.target.value)}
            onBlur={() => onUpdate(node.id, { label: name })}
            onKeyDown={e => e.key === "Enter" && onUpdate(node.id, { label: name })}
          />
        </div>

        {/* Reliability slider — point estimate */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className={labelBase}>Reliability R</label>
            <span className="text-[11px] font-mono font-semibold" style={{ color }}>{(rNum * 100).toFixed(2)}%</span>
          </div>
          <input
            type="range" min={0} max={1} step={0.001} className="w-full accent-blue-500"
            value={r}
            onChange={e => { setR(e.target.value); onUpdate(node.id, { reliability: parseFloat(e.target.value) }); }}
            onMouseUp={commitR}
          />
          <input className={inputBase} value={r} onChange={e => setR(e.target.value)} onBlur={commitR} onKeyDown={e => e.key === "Enter" && commitR()} />
        </div>

        {/* Failure model */}
        <div>
          <p className={sectionLabel}>Failure Model</p>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className={labelBase}>Distribution</label>
                <select
                  className={inputBase}
                  value={failureDist}
                  onChange={e => { setFailureDist(e.target.value); onUpdate(node.id, { failureDistribution: e.target.value }); }}
                >
                  <option value="exponential">Exponential</option>
                  <option value="weibull">Weibull</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className={labelBase}>MTTF (h)</label>
                <input
                  className={inputBase}
                  value={mttf}
                  onChange={e => setMttf(e.target.value)}
                  onBlur={() => onUpdate(node.id, { mttf: numOrNull(mttf) })}
                  placeholder="e.g. 50000"
                />
              </div>
            </div>
            {failureDist === "weibull" && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className={labelBase}>β (shape)</label>
                  <input
                    className={inputBase}
                    value={beta}
                    onChange={e => setBeta(e.target.value)}
                    onBlur={() => onUpdate(node.id, { weibullBeta: numOrNull(beta) })}
                    placeholder="e.g. 2.5"
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelBase}>η (scale, h)</label>
                  <input
                    className={inputBase}
                    value={eta}
                    onChange={e => setEta(e.target.value)}
                    onBlur={() => onUpdate(node.id, { weibullEta: numOrNull(eta) })}
                    placeholder="e.g. 60000"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Repair model — presence of MTTR makes block repairable */}
        <div>
          <p className={sectionLabel}>Repair Model</p>
          <div className="space-y-1">
            <label className={labelBase}>MTTR (h, blank = non-repairable)</label>
            <input
              className={inputBase}
              value={mttr}
              onChange={e => setMttr(e.target.value)}
              onBlur={() => onUpdate(node.id, { mttr: numOrNull(mttr) })}
              placeholder="e.g. 8"
            />
            {mttr.trim() && (
              <p className="text-[9px] font-mono text-emerald-500 mt-1">
                Repairable → run Monte Carlo for availability
              </p>
            )}
          </div>
        </div>

        {/* Redundancy */}
        <div>
          <p className={sectionLabel}>Redundancy</p>
          <div className="space-y-2">
            <div className="space-y-1">
              <label className={labelBase}>Configuration</label>
              <select
                className={inputBase}
                value={redundancy}
                onChange={e => { setRedundancy(e.target.value); onUpdate(node.id, { redundancyType: e.target.value }); }}
              >
                <option value="none">None (single)</option>
                <option value="k-out-of-n">k-out-of-n (active)</option>
                <option value="standby">k-out-of-n with standby</option>
              </select>
            </div>
            {isKofN && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className={labelBase}>k (required)</label>
                  <input
                    type="number" min={1}
                    className={inputBase}
                    value={kVal}
                    onChange={e => setKVal(e.target.value)}
                    onBlur={() => onUpdate(node.id, { kValue: intOrNull(kVal) })}
                    placeholder="e.g. 2"
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelBase}>n (total)</label>
                  <input
                    type="number" min={1}
                    className={inputBase}
                    value={nVal}
                    onChange={e => setNVal(e.target.value)}
                    onBlur={() => onUpdate(node.id, { nValue: intOrNull(nVal) })}
                    placeholder="e.g. 3"
                  />
                </div>
              </div>
            )}
            {isStandby && (
              <>
                <div className="space-y-1">
                  <label className={labelBase}>Standby Type</label>
                  <select
                    className={inputBase}
                    value={standbyType}
                    onChange={e => { setStandbyType(e.target.value); onUpdate(node.id, { standbyType: e.target.value }); }}
                  >
                    <option value="hot">Hot (fails at active rate)</option>
                    <option value="cold">Cold (cannot fail in standby)</option>
                    <option value="warm">Warm (custom standby rate)</option>
                  </select>
                </div>
                {standbyType === "warm" && (
                  <div className="space-y-1">
                    <label className={labelBase}>Standby Failure Rate (1/h)</label>
                    <input
                      className={inputBase}
                      value={standbyRate}
                      onChange={e => setStandbyRate(e.target.value)}
                      onBlur={() => onUpdate(node.id, { standbyFailureRate: numOrNull(standbyRate) })}
                      placeholder="e.g. 1e-6"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground/60 font-mono leading-relaxed pt-1 border-t border-border">
          Drag handles between blocks to connect. Adding MTTR enables repairable-system Monte Carlo.
        </p>
      </div>
    </div>
  );
}

// ─── Flow Editor (inner — must be inside ReactFlowProvider) ───────────────────

function RbdFlowEditor({
  diagramId,
  blocks,
  connections,
  diagramName,
}: {
  diagramId: number;
  blocks: RbdBlock[];
  connections: RbdConnection[];
  diagramName: string;
}) {
  const { fitView } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<NodeData>>(blocksToNodes(blocks));
  const [edges, setEdges, onEdgesChange] = useEdgesState(connectionsToEdges(connections));
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [results, setResults] = useState<ComputeResult | null>(null);
  const [computing, setComputing] = useState(false);
  const [mcResults, setMcResults] = useState<MonteCarloResult | null>(null);
  const [mcRunning, setMcRunning] = useState(false);
  const dragSaveRef = useRef<ReturnType<typeof setTimeout>>();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const bootstrap = async () => {
      if (blocks.length === 0) {
        const [srcRes, snkRes] = await Promise.all([
          fetch(`${API_BASE}/rbd/${diagramId}/blocks`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "IN", blockType: "source", reliability: 1, positionX: 60, positionY: 200 }),
          }),
          fetch(`${API_BASE}/rbd/${diagramId}/blocks`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "OUT", blockType: "sink", reliability: 1, positionX: 520, positionY: 200 }),
          }),
        ]);
        const src: RbdBlock = await srcRes.json();
        const snk: RbdBlock = await snkRes.json();
        const newNodes: Node<NodeData>[] = [
          { id: String(src.id), type: "sourceNode", position: { x: 60, y: 200 }, data: { label: "IN", reliability: 1, blockType: "source", dbId: src.id }, deletable: false, selectable: false },
          { id: String(snk.id), type: "sinkNode", position: { x: 520, y: 200 }, data: { label: "OUT", reliability: 1, blockType: "sink", dbId: snk.id }, deletable: false, selectable: false },
        ];
        setNodes(newNodes);
        setTimeout(() => fitView({ padding: 0.35, duration: 400 }), 100);
        return;
      }
      const allAtOrigin = nodes.every(n => n.position.x === 0 && n.position.y === 0);
      if (allAtOrigin && nodes.length > 1) {
        const laid = getLayoutedNodes(nodes, edges);
        setNodes(laid);
        setTimeout(() => fitView({ padding: 0.25, duration: 400 }), 100);
        for (const n of laid) {
          fetch(`${API_BASE}/rbd/${diagramId}/blocks/${n.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ positionX: n.position.x, positionY: n.position.y }),
          });
        }
      } else {
        setTimeout(() => fitView({ padding: 0.25, duration: 400 }), 150);
      }
    };

    bootstrap();
  }, []);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) ?? null;

  // ── Node changes ──────────────────────────────────────────────────────────

  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    const removes = changes.filter(c => c.type === "remove");
    onNodesChange(changes.filter(c => c.type !== "remove"));
    for (const ch of removes) {
      if (ch.type === "remove") {
        fetch(`${API_BASE}/rbd/${diagramId}/blocks/${ch.id}`, { method: "DELETE" });
        if (selectedNodeId === ch.id) setSelectedNodeId(null);
      }
    }
  }, [diagramId, onNodesChange, selectedNodeId]);

  // ── Edge changes ──────────────────────────────────────────────────────────

  const handleEdgesChange = useCallback((changes: EdgeChange[]) => {
    const removes = changes.filter(c => c.type === "remove");
    onEdgesChange(changes.filter(c => c.type !== "remove"));
    for (const ch of removes) {
      if (ch.type === "remove") {
        // Skip temp IDs (those start with "temp-"); only delete real DB IDs
        if (ch.id.startsWith("temp-")) continue;
        const connId = parseInt(ch.id);
        if (!isNaN(connId)) {
          fetch(`${API_BASE}/rbd/${diagramId}/connections/${connId}`, { method: "DELETE" });
        }
      }
    }
  }, [diagramId, onEdgesChange]);

  // ── Connect ───────────────────────────────────────────────────────────────

  const onConnect: OnConnect = useCallback(async (connection: Connection) => {
    const fromBlockId = parseInt(connection.source);
    const toBlockId = parseInt(connection.target);
    if (isNaN(fromBlockId) || isNaN(toBlockId)) return;

    // Optimistically add the edge immediately so existing edges are never lost
    const tempId = `temp-${fromBlockId}-${toBlockId}-${Date.now()}`;
    const edgeBase = {
      source: connection.source,
      target: connection.target,
      animated: true,
      style: { stroke: "#3b82f6", strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: "#3b82f6" },
    };
    setEdges(prev => addEdge({ ...edgeBase, id: tempId }, prev));

    try {
      const res = await fetch(`${API_BASE}/rbd/${diagramId}/connections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromBlockId, toBlockId }),
      });
      const conn = await res.json();
      // Swap temp ID for the real DB ID
      setEdges(prev => prev.map(e => e.id === tempId ? { ...e, id: String(conn.id) } : e));
    } catch (e) {
      console.error("Failed to create connection:", e);
      // Roll back on failure
      setEdges(prev => prev.filter(e => e.id !== tempId));
    }
  }, [diagramId, setEdges]);

  // ── Drag stop → save position ────────────────────────────────────────────

  const onNodeDragStop = useCallback((_: React.MouseEvent, node: Node) => {
    clearTimeout(dragSaveRef.current);
    dragSaveRef.current = setTimeout(() => {
      fetch(`${API_BASE}/rbd/${diagramId}/blocks/${node.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionX: node.position.x, positionY: node.position.y }),
      });
    }, 300);
  }, [diagramId]);

  // ── Add block ────────────────────────────────────────────────────────────

  const handleAddBlock = useCallback(async () => {
    const centerX = 250 + Math.random() * 100;
    const centerY = 100 + Math.random() * 150;
    // Auto-name: find next available "Block N" or numeric suffix
    const existingNames = nodes.filter(n => (n.data as NodeData).blockType === "component").map(n => String((n.data as NodeData).label ?? ""));
    let idx = existingNames.length + 1;
    while (existingNames.includes(`Block ${idx}`)) idx++;
    const name = `Block ${idx}`;
    try {
      const res = await fetch(`${API_BASE}/rbd/${diagramId}/blocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, blockType: "component", reliability: 0.99, positionX: centerX, positionY: centerY }),
      });
      const block: RbdBlock = await res.json();
      const newNode: Node<NodeData> = {
        id: String(block.id),
        type: "componentNode",
        position: { x: block.positionX, y: block.positionY },
        data: { label: block.name, reliability: block.reliability, mttf: block.mttf, blockType: "component", dbId: block.id },
        deletable: true,
        selectable: true,
      };
      setNodes(prev => [...prev, newNode]);
      setSelectedNodeId(String(block.id));
    } catch (e) {
      console.error("Failed to add block:", e);
    }
  }, [diagramId, setNodes]);

  // ── Delete block ─────────────────────────────────────────────────────────

  const handleDeleteBlock = useCallback(async (nodeId: string) => {
    await fetch(`${API_BASE}/rbd/${diagramId}/blocks/${nodeId}`, { method: "DELETE" });
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setEdges(prev => prev.filter(e => e.source !== nodeId && e.target !== nodeId));
    setSelectedNodeId(null);
  }, [diagramId, setNodes, setEdges]);

  // ── Update block properties ───────────────────────────────────────────────

  const handleUpdateBlock = useCallback(async (nodeId: string, changes: PanelChanges) => {
    setNodes(prev => prev.map(n => n.id === nodeId
      ? { ...n, data: { ...n.data, ...changes } as NodeData }
      : n
    ));
    const payload: Record<string, unknown> = {};
    if (changes.label !== undefined) payload.name = changes.label;
    const passthrough: (keyof PanelChanges)[] = [
      "reliability", "mttf", "mttr",
      "failureDistribution", "weibullBeta", "weibullEta",
      "redundancyType", "kValue", "nValue",
      "standbyType", "standbyFailureRate",
    ];
    for (const k of passthrough) {
      if (changes[k] !== undefined) payload[k] = changes[k];
    }
    if (Object.keys(payload).length > 0) {
      fetch(`${API_BASE}/rbd/${diagramId}/blocks/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
  }, [diagramId, setNodes]);

  // ── Auto layout ───────────────────────────────────────────────────────────

  const handleAutoLayout = useCallback(() => {
    const laid = getLayoutedNodes(nodes, edges);
    setNodes(laid);
    setTimeout(() => fitView({ padding: 0.25, duration: 400 }), 50);
    for (const n of laid) {
      fetch(`${API_BASE}/rbd/${diagramId}/blocks/${n.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionX: n.position.x, positionY: n.position.y }),
      });
    }
  }, [nodes, edges, setNodes, fitView, diagramId]);

  // ── Compute ───────────────────────────────────────────────────────────────

  const handleCompute = useCallback(async () => {
    setComputing(true);
    setMcResults(null);
    try {
      const res = await fetch(`${API_BASE}/rbd/${diagramId}/compute`, { method: "POST" });
      const data: ComputeResult = await res.json();
      setResults(data);
    } catch (e) {
      console.error("Compute failed:", e);
    } finally {
      setComputing(false);
    }
  }, [diagramId]);

  const handleMonteCarlo = useCallback(async () => {
    setMcRunning(true);
    try {
      const res = await fetch(`${API_BASE}/rbd/${diagramId}/monte-carlo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numIterations: 5000, confidenceLevel: 0.95, numTimePoints: 50 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error("Monte Carlo failed:", err);
        return;
      }
      const data: MonteCarloResult = await res.json();
      setMcResults(data);
    } catch (e) {
      console.error("Monte Carlo failed:", e);
    } finally {
      setMcRunning(false);
    }
  }, [diagramId]);

  const blockCount = nodes.filter(n => n.data.blockType === "component").length;
  // MC results take precedence when present
  const sysR = mcResults?.finalReliability?.reliability ?? results?.systemReliability;
  const sysMttf = mcResults?.systemMttf ?? results?.systemMttf;
  const sysAvail = mcResults?.finalAvailability?.availability ?? results?.systemAvailability;
  const isRepairable = mcResults?.isRepairable ?? results?.isRepairable;
  // Detect repairable system from blocks — used for smart MC recommendation
  const hasRepairableBlock = nodes.some(n => {
    const d = n.data as NodeData;
    return d.blockType === "component" && d.mttr != null && (d.mttr ?? 0) > 0;
  });
  const hasStandbyBlock = nodes.some(n => {
    const d = n.data as NodeData;
    return d.blockType === "component" && d.redundancyType === "standby";
  });
  const recommendsMC = hasRepairableBlock || hasStandbyBlock;

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* KPI bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground font-mono mb-1">
            System Reliability {mcResults ? <span className="text-[9px] text-emerald-500 ml-1">MC</span> : null}
          </p>
          <p className={cn("text-2xl font-bold tabular-nums", sysR != null ? (sysR >= 0.99 ? "text-emerald-500" : sysR >= 0.95 ? "text-cyan-500" : sysR >= 0.90 ? "text-amber-500" : "text-red-500") : "text-muted-foreground/50")}>
            {sysR != null ? `${(sysR * 100).toFixed(3)}%` : "—"}
          </p>
          {mcResults?.finalReliability && (
            <p className="text-[10px] font-mono text-muted-foreground mt-1">
              CB [{(mcResults.finalReliability.reliabilityLower * 100).toFixed(2)}%, {(mcResults.finalReliability.reliabilityUpper * 100).toFixed(2)}%]
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground font-mono mb-1">
            {isRepairable ? "Availability A(t)" : "Availability"}
            {mcResults ? <span className="text-[9px] text-emerald-500 ml-1">MC</span> : null}
          </p>
          <p className="text-2xl font-bold tabular-nums text-sky-500">
            {sysAvail != null ? `${(sysAvail * 100).toFixed(3)}%` : "—"}
          </p>
          {mcResults?.steadyStateAvailability != null && (
            <p className="text-[10px] font-mono text-emerald-500 mt-1">
              A∞ = {(mcResults.steadyStateAvailability * 100).toFixed(3)}%
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground font-mono mb-1">System MTTF</p>
          <p className="text-2xl font-bold tabular-nums text-blue-500">
            {sysMttf != null ? `${sysMttf.toLocaleString(undefined, { maximumFractionDigits: 0 })} h` : "—"}
          </p>
          {mcResults?.systemMtbf != null && (
            <p className="text-[10px] font-mono text-muted-foreground mt-1">
              MTBF = {mcResults.systemMtbf.toFixed(0)}h · MTTR = {mcResults.systemMttr?.toFixed(1)}h
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground font-mono mb-1">Component Blocks</p>
          <p className="text-2xl font-bold tabular-nums">{blockCount}</p>
          {mcResults && (
            <p className="text-[10px] font-mono text-muted-foreground mt-1">
              {mcResults.numIterations.toLocaleString()} runs · {mcResults.numPaths} paths
            </p>
          )}
        </Card>
      </div>

      {/* Canvas */}
      <div className="relative rounded-xl border border-border overflow-hidden" style={{ height: 480 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={onNodeDragStop}
          onNodeClick={(_, node) => setSelectedNodeId(node.id === selectedNodeId ? null : node.id)}
          onPaneClick={() => setSelectedNodeId(null)}
          deleteKeyCode={["Delete", "Backspace"]}
          fitView
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            animated: true,
            style: { stroke: "#3b82f6", strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#3b82f6" },
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="hsl(var(--border))" />
          <Controls showInteractive={false} className="bg-card border border-border rounded-lg shadow" />
          <MiniMap
            nodeColor={n => {
              if (n.type === "sourceNode") return "#3b82f6";
              if (n.type === "sinkNode") return "#64748b";
              const r = (n.data as NodeData).reliability ?? 0.9;
              return getReliabilityColor(r);
            }}
            maskColor="hsl(var(--background)/80)"
            className="border border-border rounded-lg"
          />
          <Panel position="top-left">
            <div className="flex items-center gap-2">
              <button
                onClick={handleAddBlock}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Block
              </button>
              <button
                onClick={handleAutoLayout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border hover:bg-muted text-xs font-medium shadow transition-colors"
                title="Auto-arrange blocks using Dagre layout"
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Auto Layout
              </button>
              <button
                onClick={handleCompute}
                disabled={computing || mcRunning}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition-colors",
                  computing || mcRunning
                    ? "bg-muted text-muted-foreground cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white"
                )}
                title="Analytical reliability — fast, exact for non-repairable systems"
              >
                {computing
                  ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Computing…</>
                  : <><Calculator className="w-3.5 h-3.5" /> Compute</>}
              </button>
              <button
                onClick={handleMonteCarlo}
                disabled={computing || mcRunning}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition-colors",
                  computing || mcRunning
                    ? "bg-muted text-muted-foreground cursor-not-allowed"
                    : "bg-sky-600 hover:bg-sky-700 text-white"
                )}
                title="Monte Carlo — required for repairable systems, gives availability A(t), MTBF, A∞ with confidence bounds"
              >
                {mcRunning
                  ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Simulating…</>
                  : <><Zap className="w-3.5 h-3.5" /> Run Monte Carlo</>}
              </button>
            </div>
          </Panel>
          <Panel position="top-right">
            <div className="text-[10px] font-mono text-muted-foreground bg-card/80 backdrop-blur border border-border rounded-lg px-2.5 py-1.5 space-y-0.5">
              <p>Drag block → reposition</p>
              <p>Drag handle → connect</p>
              <p>Click block → edit properties</p>
              <p>Select + Delete → remove</p>
            </div>
          </Panel>
        </ReactFlow>

        {/* Floating properties panel */}
        <PropertiesPanel
          node={selectedNode as Node<NodeData> | null}
          onUpdate={handleUpdateBlock}
          onDelete={handleDeleteBlock}
        />
      </div>

      {/* Monte Carlo: Availability + Hazard charts */}
      {mcResults && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
              Availability A(t) <span className="text-emerald-500 ml-1">· {(mcResults.confidenceLevel * 100).toFixed(0)}% Clopper-Pearson CB</span>
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={mcResults.availabilityCurve} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -3, style: AXIS_STYLE }} />
                <YAxis domain={[0, 1]} tick={AXIS_STYLE} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => `${(v * 100).toFixed(3)}%`} />
                <Line type="monotone" dataKey="availabilityUpper" stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Upper CB" />
                <Line type="monotone" dataKey="availability" stroke="#0ea5e9" strokeWidth={2} dot={false} name="A(t)" />
                <Line type="monotone" dataKey="availabilityLower" stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Lower CB" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Hazard Rate h(t)</p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={mcResults.hazardCurve} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -3, style: AXIS_STYLE }} />
                <YAxis tick={AXIS_STYLE} tickFormatter={v => v.toExponential(1)} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => v.toExponential(3)} />
                <Line type="monotone" dataKey="hazard" stroke="#f59e0b" strokeWidth={2} dot={false} name="h(t)" />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-[10px] font-mono text-muted-foreground mt-2">
              h(t) = w(t) / A(t). Increasing → wear-out; flat → constant rate (exponential); decreasing → infant mortality.
            </p>
          </Card>
        </div>
      )}

      {/* Results */}
      {(results || mcResults) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* R(t) Curve */}
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
              System Reliability R(t) {mcResults && <span className="text-emerald-500 ml-1">· Monte Carlo</span>}
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={mcResults?.reliabilityCurve ?? results.reliabilityCurve} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="time" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -3, style: AXIS_STYLE }} />
                <YAxis domain={[0, 1]} tick={AXIS_STYLE} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => `${(v * 100).toFixed(2)}%`} />
                {mcResults && <Line type="monotone" dataKey="reliabilityUpper" stroke="#60a5fa" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Upper CB" />}
                <Line type="monotone" dataKey="reliability" stroke="#3b82f6" strokeWidth={2} dot={false} name="R(t)" />
                {mcResults && <Line type="monotone" dataKey="reliabilityLower" stroke="#60a5fa" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Lower CB" />}
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Birnbaum Importance */}
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Component Importance (Birnbaum)</p>
            {results.importanceRanking.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={results.importanceRanking.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={AXIS_STYLE} domain={[0, 1]} tickFormatter={v => v.toFixed(2)} />
                    <YAxis type="category" dataKey="blockName" tick={AXIS_STYLE} width={90} />
                    <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [v.toFixed(6), "Importance"]} />
                    <Bar dataKey="birnbaumImportance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-3 space-y-1.5">
                  {results.importanceRanking.map((item, i) => (
                    <div key={item.blockName} className="flex items-center gap-2 text-xs font-mono">
                      <span className="w-4 text-muted-foreground text-right">{i + 1}.</span>
                      <span className="flex-1 truncate">{item.blockName}</span>
                      <span className={cn("font-semibold", i === 0 ? "text-red-400" : "text-muted-foreground")}>
                        {item.birnbaumImportance.toFixed(4)}
                      </span>
                      {i === 0 && <span className="text-[9px] bg-red-500/10 text-red-400 px-1.5 rounded font-mono">CRITICAL</span>}
                    </div>
                  ))}
                </div>
                {results.weakestBlock && (
                  <p className="text-xs font-mono text-amber-500 mt-3">
                    ⚠ Weakest link: <span className="font-semibold">{results.weakestBlock}</span>
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground font-mono">No component blocks to rank.</p>
            )}
          </Card>
        </div>
      )}

      {!results && !mcResults && (
        <Card className="p-8 flex flex-col items-center gap-3 text-center border-dashed">
          <Zap className="w-8 h-8 text-muted-foreground/30" />
          {recommendsMC ? (
            <>
              <p className="text-sm text-muted-foreground max-w-lg">
                This system has {hasRepairableBlock ? "repairable" : ""}{hasRepairableBlock && hasStandbyBlock ? " and " : ""}{hasStandbyBlock ? "standby-redundant" : ""} blocks.
                Click <span className="font-mono bg-sky-500/10 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded text-xs">Run Monte Carlo</span> to compute availability A(t), MTBF, and steady-state metrics with confidence bounds.
              </p>
              <p className="text-[11px] text-muted-foreground/70 font-mono">
                Compute (analytical) gives reliability only — it cannot model repair cycles or standby switching.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground max-w-lg">
              Click <span className="font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded text-xs">Compute</span> for an instant analytical result, or <span className="font-mono bg-sky-500/10 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded text-xs">Run Monte Carlo</span> for confidence bounds and detailed availability/hazard curves.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

// ─── Page wrapper ─────────────────────────────────────────────────────────────

export default function RbdDetail() {
  const [, params] = useRoute("/rbd/:id");
  const id = Number(params?.id);
  const { data: diagram, isLoading } = useGetRbdDiagram(id, { query: { enabled: !!id } });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (diagram) setReady(true);
  }, [diagram]);

  const blocks: RbdBlock[] = (diagram as any)?.blocks ?? [];
  const connections: RbdConnection[] = (diagram as any)?.connections ?? [];

  return (
    <Layout>
      <div className="space-y-6 pb-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/rbd" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">{(diagram as any)?.name ?? "Loading…"}</h1>
            {(diagram as any)?.description && (
              <p className="text-sm text-muted-foreground font-mono mt-0.5">{(diagram as any).description}</p>
            )}
          </div>
        </div>

        {isLoading || !ready ? (
          <div className="flex items-center gap-2 py-12 text-muted-foreground font-mono text-sm justify-center">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading diagram…
          </div>
        ) : (
          <ReactFlowProvider>
            <RbdFlowEditor
              diagramId={id}
              blocks={blocks}
              connections={connections}
              diagramName={(diagram as any)?.name ?? ""}
            />
          </ReactFlowProvider>
        )}
      </div>
    </Layout>
  );
}
