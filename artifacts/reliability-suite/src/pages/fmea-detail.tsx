import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useGetFmeaStudy } from "@workspace/api-client-react";
import { useFmeaMutations } from "@/hooks/use-fmea";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import { ArrowLeft, Plus, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = ["Worksheet", "Risk Matrix", "RPN Pareto"];

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "JetBrains Mono",
  fontSize: "12px",
};

function getRpnColor(rpn: number) {
  if (rpn >= 200) return "bg-red-500/20 text-red-400 border-red-500/30";
  if (rpn >= 100) return "bg-orange-500/20 text-orange-400 border-orange-500/30";
  if (rpn >= 50) return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
}

function getRpnBarColor(rpn: number) {
  if (rpn >= 200) return "#ef4444";
  if (rpn >= 100) return "#f97316";
  if (rpn >= 50) return "#f59e0b";
  return "#22c55e";
}

function getRiskZoneColor(s: number, o: number): string {
  const risk = s * o;
  if (risk >= 64) return "rgba(239,68,68,0.35)";
  if (risk >= 36) return "rgba(249,115,22,0.30)";
  if (risk >= 16) return "rgba(245,158,11,0.25)";
  if (risk >= 4) return "rgba(34,197,94,0.20)";
  return "rgba(100,116,139,0.10)";
}

function getRiskLabel(s: number, o: number): string {
  const r = s * o;
  if (r >= 64) return "CRITICAL";
  if (r >= 36) return "HIGH";
  if (r >= 16) return "MEDIUM";
  return "LOW";
}

function RiskMatrix({ modes }: { modes: any[] }) {
  const cellSize = 42;
  const labelW = 28;
  const topH = 28;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-6">
        {/* Matrix grid */}
        <div className="overflow-auto">
          <div className="relative" style={{ paddingLeft: labelW, paddingTop: topH }}>
            {/* Top axis label */}
            <div className="absolute top-0 left-0 right-0 flex items-center justify-center text-xs text-muted-foreground font-mono" style={{ height: topH, left: labelW }}>
              Occurrence →
            </div>
            {/* Left axis label */}
            <div
              className="absolute text-xs text-muted-foreground font-mono"
              style={{
                left: 0, top: topH, width: labelW,
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                height: 10 * cellSize,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              Severity →
            </div>

            {/* Column headers */}
            <div className="flex" style={{ marginBottom: 2 }}>
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="flex items-center justify-center text-xs text-muted-foreground font-mono font-bold" style={{ width: cellSize }}>
                  {i + 1}
                </div>
              ))}
            </div>

            {/* Grid rows (S from 10 down to 1) */}
            {Array.from({ length: 10 }, (_, rowIdx) => {
              const s = 10 - rowIdx;
              return (
                <div key={s} className="flex items-center" style={{ marginBottom: 2 }}>
                  {/* Row header */}
                  <div
                    className="flex items-center justify-center text-xs text-muted-foreground font-mono font-bold"
                    style={{ width: labelW, position: "absolute", left: 0 }}
                  >
                    {s}
                  </div>
                  {/* Cells */}
                  {Array.from({ length: 10 }, (_, colIdx) => {
                    const o = colIdx + 1;
                    const cellModes = modes.filter(m => m.severity === s && m.occurrence === o);
                    const bg = getRiskZoneColor(s, o);
                    return (
                      <div
                        key={o}
                        title={`S=${s}, O=${o} — Risk=${s * o}\n${cellModes.map(m => m.failureMode).join(", ") || "No modes"}`}
                        style={{ width: cellSize, height: cellSize, backgroundColor: bg }}
                        className="border border-border/20 relative flex flex-wrap items-center justify-center gap-0.5 text-center"
                      >
                        {cellModes.map((m, mi) => (
                          <div
                            key={mi}
                            className="rounded-full flex items-center justify-center font-mono font-bold text-white shadow"
                            style={{
                              width: 18, height: 18, fontSize: 8,
                              backgroundColor: getRpnBarColor(m.rpn),
                              title: m.failureMode,
                            }}
                          >
                            {m.rpn}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend + mode list */}
        <div className="space-y-4 min-w-[220px]">
          <div className="space-y-2">
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Risk Zones</div>
            {[
              { label: "Critical (S×O ≥ 64)", color: "rgba(239,68,68,0.5)" },
              { label: "High (S×O ≥ 36)", color: "rgba(249,115,22,0.5)" },
              { label: "Medium (S×O ≥ 16)", color: "rgba(245,158,11,0.45)" },
              { label: "Low (S×O < 16)", color: "rgba(34,197,94,0.35)" },
            ].map(z => (
              <div key={z.label} className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-4 h-4 rounded border border-border/30" style={{ backgroundColor: z.color }} />
                {z.label}
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t border-border/30 pt-3">
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Failure Modes</div>
            {modes.map(m => (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white font-bold font-mono"
                  style={{ fontSize: 7, backgroundColor: getRpnBarColor(m.rpn) }}
                >
                  {m.rpn}
                </div>
                <span className="text-muted-foreground truncate max-w-[160px]">{m.failureMode}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Risk summary table */}
      <div className="grid grid-cols-4 gap-3 mt-4">
        {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map(zone => {
          const count = modes.filter(m => getRiskLabel(m.severity, m.occurrence) === zone).length;
          const colorMap: Record<string, string> = { CRITICAL: "text-red-400 border-red-500/30 bg-red-500/10", HIGH: "text-orange-400 border-orange-500/30 bg-orange-500/10", MEDIUM: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10", LOW: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" };
          return (
            <div key={zone} className={cn("rounded-lg p-3 border text-center", colorMap[zone])}>
              <div className="text-xl font-bold font-mono">{count}</div>
              <div className="text-xs font-mono uppercase">{zone}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function FmeaDetail() {
  const [, params] = useRoute("/fmea/:id");
  const id = Number(params?.id);
  const { data: study, isLoading } = useGetFmeaStudy(id, { query: { enabled: !!id } });
  const { addMode, updateMode } = useFmeaMutations();
  const [activeTab, setActiveTab] = useState("Worksheet");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [modeForm, setModeForm] = useState<any>({ severity: 1, occurrence: 1, detection: 1 });
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleAdd = async () => {
    await addMode({ id, data: modeForm });
    setIsAddOpen(false);
    setModeForm({ severity: 1, occurrence: 1, detection: 1 });
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    await updateMode({ modeId: editingId, data: modeForm });
    setEditingId(null);
  };

  const openEdit = (mode: any) => {
    setModeForm(mode);
    setEditingId(mode.id);
  };

  if (isLoading || !study) {
    return <Layout><div className="p-8 font-mono text-muted-foreground">Loading FMEA Worksheet...</div></Layout>;
  }

  const modes = study.failureModes ?? [];
  const sortedByRpn = [...modes].sort((a, b) => b.rpn - a.rpn);
  const criticalCount = modes.filter(m => m.rpn >= 200).length;
  const highCount = modes.filter(m => m.rpn >= 100 && m.rpn < 200).length;
  const avgRpn = modes.length > 0 ? modes.reduce((s, m) => s + m.rpn, 0) / modes.length : 0;

  return (
    <Layout>
      <div className="space-y-4 animate-in fade-in pb-20">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/40 pb-4">
          <div className="flex items-center gap-4">
            <Link href="/fmea" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{study.name}</h1>
              <p className="text-muted-foreground font-mono text-sm">System: {study.systemName} • Rev {study.revision}</p>
            </div>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" /> Add Row
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl bg-card border-border">
              <DialogHeader><DialogTitle>Add Failure Mode</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2"><label className="text-xs">Component</label><Input value={modeForm.component || ""} onChange={e => setModeForm({ ...modeForm, component: e.target.value })} /></div>
                <div className="space-y-2"><label className="text-xs">Function</label><Input value={modeForm.function || ""} onChange={e => setModeForm({ ...modeForm, function: e.target.value })} /></div>
                <div className="col-span-2 space-y-2"><label className="text-xs">Failure Mode</label><Input value={modeForm.failureMode || ""} onChange={e => setModeForm({ ...modeForm, failureMode: e.target.value })} /></div>
                <div className="space-y-2"><label className="text-xs">Effects</label><Textarea value={modeForm.failureEffect || ""} onChange={e => setModeForm({ ...modeForm, failureEffect: e.target.value })} /></div>
                <div className="space-y-2"><label className="text-xs">Causes</label><Textarea value={modeForm.failureCause || ""} onChange={e => setModeForm({ ...modeForm, failureCause: e.target.value })} /></div>
                <div className="col-span-2 flex gap-4 p-4 bg-secondary/20 rounded-lg border border-border/50">
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Severity (1-10)</label><Input type="number" min={1} max={10} value={modeForm.severity} onChange={e => setModeForm({ ...modeForm, severity: parseInt(e.target.value) })} className="font-mono bg-background" /></div>
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Occurrence (1-10)</label><Input type="number" min={1} max={10} value={modeForm.occurrence} onChange={e => setModeForm({ ...modeForm, occurrence: parseInt(e.target.value) })} className="font-mono bg-background" /></div>
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Detection (1-10)</label><Input type="number" min={1} max={10} value={modeForm.detection} onChange={e => setModeForm({ ...modeForm, detection: parseInt(e.target.value) })} className="font-mono bg-background" /></div>
                  <div className="flex-1 flex flex-col justify-end">
                    <div className="text-center p-2 bg-background border border-border rounded font-mono font-bold text-lg">
                      {(modeForm.severity || 1) * (modeForm.occurrence || 1) * (modeForm.detection || 1)}
                    </div>
                  </div>
                </div>
                <div className="col-span-2 space-y-2"><label className="text-xs">Recommended Actions</label><Textarea value={modeForm.recommendedActions || ""} onChange={e => setModeForm({ ...modeForm, recommendedActions: e.target.value })} /></div>
                <div className="space-y-2"><label className="text-xs">Responsibility</label><Input value={modeForm.responsibility || ""} onChange={e => setModeForm({ ...modeForm, responsibility: e.target.value })} /></div>
              </div>
              <Button onClick={handleAdd} className="w-full mt-4">Save Row</Button>
            </DialogContent>
          </Dialog>
        </div>

        {/* KPI bar */}
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-secondary/20 border border-border/30 rounded-xl p-3 text-center">
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Total Modes</div>
            <div className="text-2xl font-bold font-mono">{modes.length}</div>
          </div>
          <div className={cn("border rounded-xl p-3 text-center", criticalCount > 0 ? "bg-red-500/10 border-red-500/30" : "bg-secondary/20 border-border/30")}>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Critical RPN ≥200</div>
            <div className={cn("text-2xl font-bold font-mono", criticalCount > 0 ? "text-red-400" : "text-foreground")}>{criticalCount}</div>
          </div>
          <div className={cn("border rounded-xl p-3 text-center", highCount > 0 ? "bg-orange-500/10 border-orange-500/30" : "bg-secondary/20 border-border/30")}>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">High RPN ≥100</div>
            <div className={cn("text-2xl font-bold font-mono", highCount > 0 ? "text-orange-400" : "text-foreground")}>{highCount}</div>
          </div>
          <div className="bg-secondary/20 border border-border/30 rounded-xl p-3 text-center">
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Avg RPN</div>
            <div className="text-2xl font-bold font-mono">{avgRpn.toFixed(0)}</div>
          </div>
        </div>

        {/* Tab bar */}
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

        {/* WORKSHEET TAB */}
        {activeTab === "Worksheet" && (
          <div className="bg-card border border-border/50 shadow-xl overflow-x-auto rounded-xl">
            <table className="w-full text-xs text-left min-w-[1100px]">
              <thead className="bg-secondary/40 font-mono text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/50">
                <tr>
                  <th className="p-3 w-44 border-r border-border/30">Item / Function</th>
                  <th className="p-3 w-44 border-r border-border/30">Failure Mode & Causes</th>
                  <th className="p-3 w-44 border-r border-border/30">Effects</th>
                  <th className="p-3 w-8 text-center border-r border-border/30">S</th>
                  <th className="p-3 w-8 text-center border-r border-border/30">O</th>
                  <th className="p-3 w-8 text-center border-r border-border/30">D</th>
                  <th className="p-3 w-14 text-center border-r border-border/30 font-bold">RPN</th>
                  <th className="p-3 border-r border-border/30">Recommended Actions</th>
                  <th className="p-3 w-14 text-center border-r border-border/30">Rev RPN</th>
                  <th className="p-3 w-8 text-center" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {modes.map(mode => (
                  <tr key={mode.id} className="hover:bg-secondary/10 transition-colors group">
                    <td className="p-3 border-r border-border/30 align-top">
                      <div className="font-medium text-foreground mb-0.5">{mode.component}</div>
                      <div className="text-muted-foreground text-[10px]">{mode.function}</div>
                    </td>
                    <td className="p-3 border-r border-border/30 align-top">
                      <div className="font-medium text-destructive mb-0.5">{mode.failureMode}</div>
                      <div className="text-muted-foreground text-[10px]">Cause: {mode.failureCause}</div>
                    </td>
                    <td className="p-3 border-r border-border/30 align-top text-muted-foreground">{mode.failureEffect}</td>
                    <td className="p-3 text-center border-r border-border/30 font-mono align-top font-bold">{mode.severity}</td>
                    <td className="p-3 text-center border-r border-border/30 font-mono align-top font-bold">{mode.occurrence}</td>
                    <td className="p-3 text-center border-r border-border/30 font-mono align-top font-bold">{mode.detection}</td>
                    <td className="p-3 text-center border-r border-border/30 align-top">
                      <div className={cn("px-2 py-0.5 rounded border font-mono font-bold text-xs inline-block", getRpnColor(mode.rpn))}>
                        {mode.rpn}
                      </div>
                    </td>
                    <td className="p-3 border-r border-border/30 align-top text-muted-foreground text-[11px]">
                      {mode.recommendedActions || <span className="opacity-30 italic">No actions defined</span>}
                      {mode.responsibility && (
                        <div className="mt-1 text-[9px] uppercase font-mono bg-secondary/30 inline-block px-1 rounded">
                          Owner: {mode.responsibility}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center border-r border-border/30 align-top">
                      {mode.revisedRpn ? (
                        <div className={cn("px-2 py-0.5 rounded border font-mono font-bold text-xs inline-block", getRpnColor(mode.revisedRpn))}>
                          {mode.revisedRpn}
                        </div>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                    <td className="p-2 text-center align-top">
                      <Dialog open={editingId === mode.id} onOpenChange={o => !o && setEditingId(null)}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(mode)}>
                            <Settings2 className="w-3 h-3 text-muted-foreground hover:text-primary" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl bg-card border-border">
                          <DialogHeader><DialogTitle>Edit Failure Mode</DialogTitle></DialogHeader>
                          <div className="grid grid-cols-2 gap-4 mt-4">
                            <div className="space-y-2"><label className="text-xs">Component</label><Input value={modeForm.component || ""} onChange={e => setModeForm({ ...modeForm, component: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-xs">Function</label><Input value={modeForm.function || ""} onChange={e => setModeForm({ ...modeForm, function: e.target.value })} /></div>
                            <div className="col-span-2 space-y-2"><label className="text-xs">Actions Taken</label><Textarea value={modeForm.actionTaken || ""} onChange={e => setModeForm({ ...modeForm, actionTaken: e.target.value })} /></div>
                            <div className="col-span-2 flex gap-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                              <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Severity</label><Input type="number" value={modeForm.revisedSeverity || ""} onChange={e => setModeForm({ ...modeForm, revisedSeverity: parseInt(e.target.value) })} className="bg-background" /></div>
                              <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Occurrence</label><Input type="number" value={modeForm.revisedOccurrence || ""} onChange={e => setModeForm({ ...modeForm, revisedOccurrence: parseInt(e.target.value) })} className="bg-background" /></div>
                              <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Detection</label><Input type="number" value={modeForm.revisedDetection || ""} onChange={e => setModeForm({ ...modeForm, revisedDetection: parseInt(e.target.value) })} className="bg-background" /></div>
                            </div>
                          </div>
                          <Button onClick={handleUpdate} className="w-full mt-4">Update Row</Button>
                        </DialogContent>
                      </Dialog>
                    </td>
                  </tr>
                ))}
                {modes.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-muted-foreground font-mono">
                      No failure modes added. Click "Add Row" to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* RISK MATRIX TAB */}
        {activeTab === "Risk Matrix" && (
          <div className="bg-card border border-border/50 rounded-xl p-6 shadow-md">
            <div className="mb-6">
              <h3 className="font-semibold text-sm">Risk Matrix — Severity × Occurrence</h3>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Each dot represents a failure mode positioned at its (S, O) coordinates. Dot colour = RPN severity.
              </p>
            </div>
            {modes.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-xl">
                Add failure modes to populate the risk matrix
              </div>
            ) : (
              <RiskMatrix modes={modes} />
            )}
          </div>
        )}

        {/* RPN PARETO TAB */}
        {activeTab === "RPN Pareto" && (
          <div className="space-y-4">
            <div className="bg-card border border-border/50 rounded-xl p-6 shadow-md" style={{ height: 80 + modes.length * 52 }}>
              <div className="mb-4">
                <h3 className="font-semibold text-sm">RPN Pareto Chart</h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">Failure modes ranked by Risk Priority Number — highest first</p>
              </div>
              {modes.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-xl">
                  Add failure modes to see the Pareto chart
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={modes.length * 48 + 20}>
                  <BarChart
                    data={sortedByRpn.map(m => ({ name: m.failureMode?.slice(0, 30) || m.component, rpn: m.rpn, component: m.component }))}
                    layout="vertical"
                    margin={{ top: 5, right: 60, bottom: 5, left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" domain={[0, 1000]} label={{ value: "RPN", position: "insideRight", offset: 10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" width={160} />
                    <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any, _: any, p: any) => [v, `RPN — ${p.payload.component}`]} />
                    <Bar dataKey="rpn" radius={[0, 4, 4, 0]} label={{ position: "right", fontSize: 11, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }}>
                      {sortedByRpn.map((m, i) => (
                        <Cell key={i} fill={getRpnBarColor(m.rpn)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Before / After RPN comparison */}
            {modes.some(m => m.revisedRpn) && (
              <div className="bg-card border border-border/50 rounded-xl p-6 shadow-md">
                <div className="mb-4">
                  <h3 className="font-semibold text-sm">Before / After RPN Comparison</h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">Original vs revised RPN after corrective actions</p>
                </div>
                <div className="space-y-2">
                  {modes.filter(m => m.revisedRpn).map(m => {
                    const reduction = ((m.rpn - m.revisedRpn) / m.rpn * 100).toFixed(0);
                    return (
                      <div key={m.id} className="flex items-center gap-3">
                        <div className="text-xs text-muted-foreground font-mono w-40 truncate">{m.failureMode}</div>
                        <div className="flex-1 flex items-center gap-2">
                          <div className="flex-1 bg-secondary/30 rounded-full h-5 relative overflow-hidden">
                            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(m.rpn / 1000) * 100}%`, backgroundColor: getRpnBarColor(m.rpn) }} />
                            <div className="absolute inset-y-0 left-0 rounded-full opacity-60" style={{ width: `${(m.revisedRpn / 1000) * 100}%`, backgroundColor: "#22c55e" }} />
                          </div>
                          <div className="text-xs font-mono text-muted-foreground w-24 text-right">
                            {m.rpn} → {m.revisedRpn} <span className="text-emerald-400">(-{reduction}%)</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
