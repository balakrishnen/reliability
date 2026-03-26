import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useGetRbdDiagram } from "@workspace/api-client-react";
import { useRbdMutations } from "@/hooks/use-rbd";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, LineChart, Line, ReferenceLine,
} from "recharts";
import { Calculator, Save, Plus, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const TABS = ["Visual Diagram", "Blocks Editor", "R(t) Curve", "Importance"];

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "JetBrains Mono",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" };

// ─── SVG Block Diagram ───────────────────────────────────────────────────────

interface Block {
  id?: number;
  name: string;
  blockType: string;
  reliability: number;
  redundancyType?: string | null;
}

interface Stage {
  blocks: Block[];
}

function groupIntoStages(blocks: Block[]): Stage[] {
  const stages: Stage[] = [];
  const comps = blocks.filter(b => b.blockType !== "source" && b.blockType !== "sink");
  let currentStage: Stage | null = null;

  for (const b of comps) {
    if (b.redundancyType === "parallel" && currentStage) {
      currentStage.blocks.push(b);
    } else {
      currentStage = { blocks: [b] };
      stages.push(currentStage);
    }
  }
  return stages;
}

function getReliabilityColor(r: number): string {
  if (r >= 0.99) return "#22c55e";
  if (r >= 0.95) return "#06b6d4";
  if (r >= 0.90) return "#f59e0b";
  return "#ef4444";
}

function RbdSvgDiagram({ blocks, results }: { blocks: Block[]; results: any }) {
  const BW = 140, BH = 52, VG = 14, HG = 90, PAD = 40;
  const stages = groupIntoStages(blocks);

  if (stages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-xl">
        Add blocks to see the diagram
      </div>
    );
  }

  const stageHeights = stages.map(s => s.blocks.length * BH + (s.blocks.length - 1) * VG);
  const maxH = Math.max(...stageHeights);
  const svgH = maxH + PAD * 2;
  const svgW = stages.length * (BW + HG) + HG + PAD * 2;

  const blockReliabilities: Record<string, number> = {};
  if (results?.importanceRanking) {
    for (const rk of results.importanceRanking) {
      blockReliabilities[rk.blockName] = rk.birnbaumImportance;
    }
  }

  const stageXCenters: number[] = stages.map((_, i) => PAD + HG / 2 + i * (BW + HG));
  const stageYCenters: number[] = stageHeights.map(h => PAD + (maxH - h) / 2);

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="w-full"
      style={{ minHeight: Math.min(svgH, 320) }}
    >
      {/* Source dot */}
      <circle cx={PAD} cy={PAD + maxH / 2} r={10} fill="#3b82f6" />
      <text x={PAD} y={PAD + maxH / 2 + 25} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize={9} fontFamily="JetBrains Mono">IN</text>

      {/* Sink dot */}
      <circle cx={svgW - PAD} cy={PAD + maxH / 2} r={10} fill="#3b82f6" />
      <text x={svgW - PAD} y={PAD + maxH / 2 + 25} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize={9} fontFamily="JetBrains Mono">OUT</text>

      {stages.map((stage, si) => {
        const sx = stageXCenters[si];
        const sy = stageYCenters[si];
        const stageH = stageHeights[si];
        const stageMidY = PAD + maxH / 2;
        const blockX = PAD + HG / 2 + si * (BW + HG);

        const prevX = si === 0 ? PAD : stageXCenters[si - 1] + BW / 2;
        const nextX = si === stages.length - 1 ? svgW - PAD : stageXCenters[si + 1] - BW / 2;

        return (
          <g key={si}>
            {/* Left bus line for parallel group */}
            {stage.blocks.length > 1 && (
              <line
                x1={blockX - HG / 3}
                y1={sy + BH / 2}
                x2={blockX - HG / 3}
                y2={sy + stageH - BH / 2}
                stroke="#3b82f6"
                strokeWidth={2}
              />
            )}
            {/* Right bus line for parallel group */}
            {stage.blocks.length > 1 && (
              <line
                x1={blockX + BW + HG / 3}
                y1={sy + BH / 2}
                x2={blockX + BW + HG / 3}
                y2={sy + stageH - BH / 2}
                stroke="#3b82f6"
                strokeWidth={2}
              />
            )}

            {stage.blocks.map((b, bi) => {
              const by = sy + bi * (BH + VG);
              const blockMidY = by + BH / 2;
              const r = b.reliability ?? 0.95;
              const col = getReliabilityColor(r);

              return (
                <g key={bi}>
                  {/* Left connector */}
                  {stage.blocks.length === 1 ? (
                    <line x1={prevX} y1={stageMidY} x2={blockX} y2={blockMidY} stroke="#3b82f6" strokeWidth={2} />
                  ) : (
                    <>
                      {si === 0 ? (
                        <line x1={prevX} y1={stageMidY} x2={blockX - HG / 3} y2={stageMidY} stroke="#3b82f6" strokeWidth={2} />
                      ) : null}
                      <line x1={blockX - HG / 3} y1={blockMidY} x2={blockX} y2={blockMidY} stroke="#3b82f6" strokeWidth={2} />
                    </>
                  )}

                  {/* Right connector */}
                  {stage.blocks.length === 1 ? (
                    <line x1={blockX + BW} y1={blockMidY} x2={nextX} y2={stageMidY} stroke="#3b82f6" strokeWidth={2} />
                  ) : (
                    <>
                      <line x1={blockX + BW} y1={blockMidY} x2={blockX + BW + HG / 3} y2={blockMidY} stroke="#3b82f6" strokeWidth={2} />
                      {si === stages.length - 1 ? (
                        <line x1={blockX + BW + HG / 3} y1={stageMidY} x2={nextX} y2={stageMidY} stroke="#3b82f6" strokeWidth={2} />
                      ) : null}
                    </>
                  )}

                  {/* Block rectangle */}
                  <rect x={blockX} y={by} width={BW} height={BH} rx={6} fill="hsl(var(--card))" stroke={col} strokeWidth={2} />

                  {/* Reliability fill bar at bottom */}
                  <rect x={blockX + 2} y={by + BH - 8} width={(BW - 4) * r} height={5} rx={2} fill={col} opacity={0.6} />

                  {/* Block name */}
                  <text x={blockX + BW / 2} y={by + 20} textAnchor="middle" fill="hsl(var(--foreground))" fontSize={11} fontWeight={600} fontFamily="JetBrains Mono">
                    {b.name.length > 14 ? b.name.slice(0, 13) + "…" : b.name}
                  </text>

                  {/* Reliability value */}
                  <text x={blockX + BW / 2} y={by + 36} textAnchor="middle" fill={col} fontSize={10} fontFamily="JetBrains Mono">
                    R = {r.toFixed(4)}
                  </text>

                  {/* Parallel tag */}
                  {b.redundancyType === "parallel" && bi > 0 && (
                    <text x={blockX - 6} y={by + BH / 2 + 4} textAnchor="end" fill="#f59e0b" fontSize={8} fontFamily="JetBrains Mono">PAR</text>
                  )}
                </g>
              );
            })}

            {/* Stage → next stage line (for single blocks) */}
            {si < stages.length - 1 && stage.blocks.length === 1 && stages[si + 1].blocks.length === 1 && (
              <line
                x1={blockX + BW}
                y1={stageMidY}
                x2={stageXCenters[si + 1] - BW / 2}
                y2={stageMidY}
                stroke="#3b82f6"
                strokeWidth={2}
              />
            )}
          </g>
        );
      })}

      {/* System reliability badge */}
      {results?.systemReliability && (
        <>
          <rect x={svgW / 2 - 70} y={svgH - 32} width={140} height={24} rx={12} fill="#3b82f6" opacity={0.15} />
          <text x={svgW / 2} y={svgH - 16} textAnchor="middle" fill="#06b6d4" fontSize={12} fontWeight={700} fontFamily="JetBrains Mono">
            System R = {(results.systemReliability * 100).toFixed(3)}%
          </text>
        </>
      )}
    </svg>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function RbdDetail() {
  const [, params] = useRoute("/rbd/:id");
  const id = Number(params?.id);
  const { data: diagram, isLoading } = useGetRbdDiagram(id, { query: { enabled: !!id } });
  const { updateRbd, computeRbd, isComputing } = useRbdMutations();

  const [activeTab, setActiveTab] = useState("Visual Diagram");
  const [blocks, setBlocks] = useState<any[]>([]);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (diagram?.blocks) setBlocks(diagram.blocks);
  }, [diagram]);

  const handleAddBlock = () =>
    setBlocks([...blocks, { name: "New Block", blockType: "component", reliability: 0.99, redundancyType: "none" }]);

  const handleRemoveBlock = (i: number) => setBlocks(blocks.filter((_, idx) => idx !== i));

  const handleUpdateBlock = (i: number, field: string, value: any) => {
    const next = [...blocks];
    next[i] = { ...next[i], [field]: value };
    setBlocks(next);
  };

  const handleSave = async () => {
    if (!diagram) return;
    await updateRbd({ id, data: { blocks: blocks as any, connections: diagram.connections as any } });
  };

  const handleCompute = async () => {
    await handleSave();
    const res = await computeRbd({ id });
    setResults(res);
    setActiveTab("Visual Diagram");
  };

  if (isLoading || !diagram) {
    return <Layout><div className="p-8 font-mono text-muted-foreground">Loading RBD...</div></Layout>;
  }

  const sysR = results?.systemReliability ?? diagram.systemReliability;
  const sysMttf = results?.systemMttf ?? diagram.systemMttf;

  return (
    <Layout>
      <div className="space-y-4 animate-in fade-in pb-20">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/rbd" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{diagram.name}</h1>
            <p className="text-muted-foreground font-mono text-sm">{diagram.description || "System reliability model"}</p>
          </div>
          <div className="ml-auto flex gap-3">
            <Button variant="outline" onClick={handleSave} className="border-border/50">
              <Save className="w-4 h-4 mr-2" /> Save
            </Button>
            <Button onClick={handleCompute} disabled={isComputing} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Calculator className="w-4 h-4 mr-2" /> {isComputing ? "Computing..." : "Compute"}
            </Button>
          </div>
        </div>

        {/* KPI bar */}
        {sysR && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 text-center">
              <div className="text-xs font-mono text-primary uppercase tracking-wider mb-1">System Reliability</div>
              <div className="text-3xl font-bold tracking-tight">{(sysR * 100).toFixed(3)}%</div>
            </div>
            <div className="bg-secondary/20 border border-border/30 rounded-xl p-4 text-center">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">System MTTF</div>
              <div className="text-2xl font-bold font-mono">{sysMttf?.toFixed(0)} <span className="text-sm text-muted-foreground">h</span></div>
            </div>
            <div className="bg-secondary/20 border border-border/30 rounded-xl p-4 text-center">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Blocks</div>
              <div className="text-2xl font-bold font-mono">{blocks.filter(b => b.blockType === "component").length}</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border/40">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors border-b-2 -mb-px",
                activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* VISUAL DIAGRAM TAB */}
        {activeTab === "Visual Diagram" && (
          <Card className="p-6 border-border/50 shadow-md min-h-[360px]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-sm">Block Diagram</h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">
                  Series chain — parallel blocks shown as branches
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> ≥99%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-cyan-500 inline-block" /> ≥95%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" /> ≥90%</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> &lt;90%</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <RbdSvgDiagram blocks={blocks} results={results} />
            </div>
            {!results && (
              <p className="text-xs text-center text-muted-foreground font-mono mt-4 border-t border-border/30 pt-4">
                Click Compute to calculate system reliability and update block colours
              </p>
            )}
          </Card>
        )}

        {/* BLOCKS EDITOR TAB */}
        {activeTab === "Blocks Editor" && (
          <Card className="border-border/50 shadow-md">
            <div className="p-4 border-b border-border/50 flex justify-between items-center bg-secondary/10">
              <h3 className="font-semibold text-sm">System Blocks — {blocks.filter(b => b.blockType === "component").length} components</h3>
              <Button size="sm" onClick={handleAddBlock} className="h-8">
                <Plus className="w-3 h-3 mr-1" /> Add Block
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-mono">
                <thead className="bg-secondary/20">
                  <tr>
                    <th className="p-3 text-left text-xs text-muted-foreground">#</th>
                    <th className="p-3 text-left text-xs text-muted-foreground">Name</th>
                    <th className="p-3 text-left text-xs text-muted-foreground">Type</th>
                    <th className="p-3 text-left text-xs text-muted-foreground">Reliability (0–1)</th>
                    <th className="p-3 text-left text-xs text-muted-foreground">MTTF (h)</th>
                    <th className="p-3 text-left text-xs text-muted-foreground">Redundancy</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {blocks.map((b, i) => (
                    <tr key={i} className="hover:bg-secondary/10">
                      <td className="p-2 text-muted-foreground text-xs w-8">{i + 1}</td>
                      <td className="p-2">
                        <Input value={b.name} onChange={e => handleUpdateBlock(i, "name", e.target.value)} className="h-8 bg-transparent border-border/50 w-36" />
                      </td>
                      <td className="p-2 w-32">
                        <Select value={b.blockType} onValueChange={v => handleUpdateBlock(i, "blockType", v)}>
                          <SelectTrigger className="h-8 bg-transparent"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="component">Component</SelectItem>
                            <SelectItem value="source">Source</SelectItem>
                            <SelectItem value="sink">Sink</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2 w-36">
                        <Input type="number" step="0.0001" min="0" max="1" value={b.reliability}
                          onChange={e => handleUpdateBlock(i, "reliability", parseFloat(e.target.value))}
                          className="h-8 bg-transparent border-border/50" />
                      </td>
                      <td className="p-2 w-28">
                        <Input type="number" value={b.mttf ?? ""} placeholder="auto"
                          onChange={e => handleUpdateBlock(i, "mttf", e.target.value ? parseFloat(e.target.value) : null)}
                          className="h-8 bg-transparent border-border/50" />
                      </td>
                      <td className="p-2 w-32">
                        <Select value={b.redundancyType ?? "none"} onValueChange={v => handleUpdateBlock(i, "redundancyType", v)}>
                          <SelectTrigger className="h-8 bg-transparent"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Series</SelectItem>
                            <SelectItem value="parallel">Parallel</SelectItem>
                            <SelectItem value="kofn">k-of-n</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-2">
                        <button onClick={() => handleRemoveBlock(i)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* R(t) CURVE TAB */}
        {activeTab === "R(t) Curve" && (
          <Card className="p-6 border-border/50 shadow-md h-[480px] flex flex-col">
            <div className="mb-4">
              <h3 className="font-semibold text-sm">System Reliability vs Time</h3>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">
                Based on exponential failure model for each block (R = exp(−t / MTTF))
              </p>
            </div>
            <div className="flex-1">
              {!results?.reliabilityCurve ? (
                <div className="h-full flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-xl">
                  Click Compute to generate the system R(t) curve
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={results.reliabilityCurve} margin={{ top: 5, right: 20, bottom: 20, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="time" tick={AXIS_STYLE} stroke="hsl(var(--border))" label={{ value: "Time (h)", position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis domain={[0, 1]} tick={AXIS_STYLE} stroke="hsl(var(--border))" tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                    <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`${(v * 100).toFixed(3)}%`, "R_sys(t)"]} labelFormatter={v => `t = ${v} h`} />
                    <ReferenceLine y={0.9} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "90%", fill: "#f59e0b", fontSize: 10 }} />
                    <ReferenceLine y={0.632} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "63.2% (MTTF)", fill: "#ef4444", fontSize: 10 }} />
                    <Line type="monotone" dataKey="reliability" stroke="#06b6d4" strokeWidth={3} dot={false} name="System R(t)" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        )}

        {/* IMPORTANCE TAB */}
        {activeTab === "Importance" && (
          <div className="space-y-4">
            {!results?.importanceRanking ? (
              <Card className="p-12 border-border/50 flex items-center justify-center">
                <div className="text-center text-muted-foreground font-mono text-sm">Click Compute to calculate importance measures</div>
              </Card>
            ) : (
              <>
                <Card className="p-6 border-border/50 shadow-md h-[380px] flex flex-col">
                  <div className="mb-4">
                    <h3 className="font-semibold text-sm">Birnbaum Importance Ranking</h3>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      IB = ∂R_sys / ∂R_i — sensitivity of system reliability to each component
                    </p>
                  </div>
                  <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[...results.importanceRanking].reverse()}
                        layout="vertical"
                        margin={{ top: 5, right: 40, bottom: 5, left: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                        <XAxis type="number" tick={AXIS_STYLE} stroke="hsl(var(--border))" tickFormatter={v => v.toFixed(4)} />
                        <YAxis type="category" dataKey="blockName" tick={{ ...AXIS_STYLE, fontSize: 10 }} stroke="hsl(var(--border))" width={120} />
                        <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [v.toFixed(6), "Birnbaum I"]} />
                        <Bar dataKey="birnbaumImportance" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Birnbaum Importance" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="border-border/50 shadow-md overflow-hidden">
                  <div className="p-4 border-b border-border/40 bg-secondary/10">
                    <h3 className="font-semibold text-sm">Ranked Components</h3>
                  </div>
                  <table className="w-full text-sm font-mono">
                    <thead className="bg-secondary/20">
                      <tr>
                        <th className="p-3 text-left text-xs text-muted-foreground">Rank</th>
                        <th className="p-3 text-left text-xs text-muted-foreground">Component</th>
                        <th className="p-3 text-right text-xs text-muted-foreground">Birnbaum Importance</th>
                        <th className="p-3 text-right text-xs text-muted-foreground">Criticality</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {results.importanceRanking.map((rk: any, i: number) => (
                        <tr key={i} className={cn("hover:bg-secondary/10", i === 0 && "bg-primary/5")}>
                          <td className="p-3">
                            <span className={cn(
                              "w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-bold",
                              i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                            )}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="p-3 font-medium">{rk.blockName}</td>
                          <td className="p-3 text-right">
                            <span className={cn("font-bold", i === 0 ? "text-primary" : "text-foreground")}>
                              {rk.birnbaumImportance.toFixed(6)}
                            </span>
                          </td>
                          <td className="p-3 text-right text-muted-foreground">
                            {sysR && rk.birnbaumImportance > 0
                              ? ((rk.birnbaumImportance * (1 - sysR)) / sysR / (results.importanceRanking[0]?.birnbaumImportance || 1) * 100).toFixed(1) + "%"
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
