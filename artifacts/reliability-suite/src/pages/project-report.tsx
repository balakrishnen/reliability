import { useEffect, useMemo, useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Printer, FileText, AlertTriangle, GitMerge, ShieldAlert, LineChart as LineChartIcon, Activity, Layers, Loader2, Target, Wrench, FlaskConical, CheckCircle2, Circle, MinusCircle, TrendingDown, BookOpen, GitFork, Thermometer, Zap, Gauge, BarChart3, TrendingUp, LayoutGrid, Shield, ClipboardList, Dices, Battery, Ruler, Calculator, Flame, Receipt, ListChecks } from "lucide-react";
import { ComposedChart, Scatter, ZAxis } from "recharts";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { cn } from "@/lib/utils";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

type Project = { id: number; name: string; description?: string | null; status: string; createdAt: string };
type LifeData = {
  id: number; projectId: number; name: string; distributionType: string; estimationMethod: string;
  beta?: number | null; eta?: number | null; mu?: number | null; sigma?: number | null; lambda?: number | null;
  mttf?: number | null; reliability90?: number | null; dataPointsCount?: number;
  dataPoints?: { time: number; suspended: boolean; quantity: number }[];
};
type Rbd = {
  id: number; projectId: number; name: string; description?: string | null;
  systemReliability?: number | null; systemMttf?: number | null; systemAvailability?: number | null;
  systemMtbf?: number | null; systemMttr?: number | null; steadyStateAvailability?: number | null;
  monteCarloRuns?: number | null; confidenceLevel?: number | null;
  blocks?: { id: number; name: string; reliability: number; mttf?: number | null; mttr?: number | null;
    failureDistribution?: string | null; redundancyType?: string | null; kValue?: number | null; nValue?: number | null }[];
};
type FailureMode = {
  id: number; component: string; function?: string; failureMode: string; failureEffect?: string;
  failureCause?: string; severity: number; occurrence: number; detection: number; rpn: number;
  recommendedAction?: string;
};
type Fmea = {
  id: number; projectId: number; name: string; systemName?: string; revision?: string;
  failureModeCount?: number; highRpnCount?: number; averageRpn?: number;
  failureModes?: FailureMode[];
};
type Fracas = {
  id: number; projectId: number; reportNumber: string; title: string; description?: string;
  failureDate?: string; system?: string; subsystem?: string; component?: string;
  status: string; severity: string; rootCause?: string; correctiveAction?: string;
};
type SnAnalysis = {
  id: number; projectId: number | null; name: string; description?: string | null; material?: string | null;
  method?: string | null; k?: number | null; nd?: number | null; sd?: number | null;
  ts?: number | null; tn?: number | null; cycleLimit?: number | null; dataPointsCount?: number;
  dataPoints?: { load: number; cycles: number; runout: boolean }[];
};
type ToolArtifact = {
  id: number;
  projectId: number;
  toolType: string;
  name: string;
  description?: string | null;
  config: Record<string, unknown>;
  results: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};
type KnowledgeDoc = {
  id: number; projectId: number | null; title: string; filename: string; fileType: string;
  fileSizeBytes?: number; isActive: boolean; compilationStatus?: string; wikiPageCount?: number;
  createdAt: string;
};

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function weibullR(t: number, beta: number, eta: number) {
  if (eta <= 0 || beta <= 0) return 1;
  return Math.exp(-Math.pow(t / eta, beta));
}
function exponentialR(t: number, lambda: number) {
  if (lambda <= 0) return 1;
  return Math.exp(-lambda * t);
}
function lognormalR(t: number, mu: number, sigma: number) {
  if (t <= 0 || sigma <= 0) return 1;
  // R(t) = 1 - Φ((ln t - μ)/σ); use erf approximation
  const z = (Math.log(t) - mu) / sigma;
  // Abramowitz & Stegun 7.1.26
  const sign = z >= 0 ? 1 : -1;
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const x = Math.abs(z) / Math.SQRT2;
  const k = 1 / (1 + p * x);
  const erf = 1 - (((((a5 * k + a4) * k) + a3) * k + a2) * k + a1) * k * Math.exp(-x * x);
  const cdf = 0.5 * (1 + sign * erf);
  return 1 - cdf;
}

function buildReliabilityCurve(ld: LifeData) {
  // Lognormal characteristic time = exp(μ); use MTTF when available, else fall back per-distribution
  const characteristicTime = ld.mttf
    ?? ld.eta
    ?? (ld.lambda ? 1 / ld.lambda : null)
    ?? (ld.distributionType === "lognormal" && ld.mu != null ? Math.exp(ld.mu) : null);
  if (!characteristicTime || characteristicTime <= 0) return [];
  const horizon = characteristicTime * 3;
  const N = 60;
  const pts: { time: number; reliability: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * horizon;
    let r = 1;
    if (ld.distributionType === "weibull" && ld.beta && ld.eta) r = weibullR(t, ld.beta, ld.eta);
    else if (ld.distributionType === "exponential" && ld.lambda) r = exponentialR(t, ld.lambda);
    else if (ld.distributionType === "lognormal" && ld.mu != null && ld.sigma) r = lognormalR(t, ld.mu, ld.sigma);
    pts.push({ time: Math.round(t), reliability: r });
  }
  return pts;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#dc2626", high: "#f59e0b", medium: "#0ea5e9", low: "#10b981",
};
const STATUS_COLORS: Record<string, string> = {
  open: "#f59e0b", investigating: "#0ea5e9", closed: "#10b981", "in-progress": "#0ea5e9",
};

// ─── Print styles ─────────────────────────────────────────────────────────────

const PRINT_CSS = `
@media print {
  @page { size: letter; margin: 0.6in 0.5in; }
  html, body { background: white !important; color: black !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; height: auto !important; overflow: visible !important; }
  /* The app Layout uses h-screen + overflow-hidden + an inner overflow-y-auto <main>.
     For print we must release every height/overflow constraint so all pages flow. */
  #root, body > div, .h-screen, [class*="h-screen"] { height: auto !important; min-height: 0 !important; overflow: visible !important; }
  main, .custom-scrollbar { height: auto !important; max-height: none !important; overflow: visible !important; flex: none !important; }
  .overflow-hidden, .overflow-y-auto, .overflow-x-auto, .overflow-auto { overflow: visible !important; }
  /* Hide all app shell chrome */
  .no-print, nav, aside, header, [data-sidebar], [role="navigation"], button { display: none !important; }
  /* Page-break primitives */
  .print-page { page-break-after: always; break-after: page; }
  .print-page:last-child { page-break-after: auto; break-after: auto; }
  /* Use avoid-break only for small visual units (KPI cards, hero blocks) */
  .avoid-break { page-break-inside: avoid; break-inside: avoid; }
  /* Allow large content cards (tables) to split across pages */
  .report-card-flowing { page-break-inside: auto; break-inside: auto; }
  .report-shell { padding: 0 !important; max-width: 100% !important; }
  .report-card { box-shadow: none !important; border: 1px solid #e5e7eb !important; background: white !important; }
  .report-section-header { color: #1e3a8a !important; }
  .recharts-wrapper, .recharts-surface { overflow: visible !important; }
  /* Tables: header repeats, individual rows stay together */
  table { page-break-inside: auto; break-inside: auto; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; break-inside: avoid; page-break-after: auto; }
  /* Restore the report content area to full width even if Layout adds padding */
  main, .max-w-7xl { max-width: 100% !important; padding: 0 !important; margin: 0 !important; }
}
`;

// ─── Sections ─────────────────────────────────────────────────────────────────

function CoverPage({ project, counts, toolsByPhase }: { project: Project; counts: { life: number; rbd: number; fmea: number; fracas: number; sn: number; docs: number; tools: number }; toolsByPhase: Record<string, ToolArtifact[]> }) {
  return (
    <div className="print-page min-h-[10in] flex flex-col justify-between py-12 avoid-break">
      <div>
        <p className="text-xs font-mono uppercase tracking-[0.3em] text-blue-600">ReliaSuite · Project Report</p>
        <h1 className="text-5xl font-bold tracking-tight mt-6 leading-tight">{project.name}</h1>
        {project.description && <p className="mt-4 text-lg text-muted-foreground max-w-2xl">{project.description}</p>}
        <div className="mt-8 flex items-center gap-3">
          <Badge variant="outline" className="text-xs">{project.status}</Badge>
          <span className="text-xs font-mono text-muted-foreground">Project #{project.id}</span>
          <span className="text-xs font-mono text-muted-foreground">·</span>
          <span className="text-xs font-mono text-muted-foreground">Created {format(new Date(project.createdAt), "MMM d, yyyy")}</span>
        </div>
      </div>
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">Lifecycle Phase Coverage</p>
        <div className="space-y-2">
          {PHASES.map(p => {
            const PHASE_KEY: Record<string, string> = {
              planning: "planning", design: "design", verification: "vv", screening: "screening", field: "field",
            };
            const toolCount = (toolsByPhase[PHASE_KEY[p.id]] ?? []).length;
            const c = (p.id === "planning" ? counts.rbd
              : p.id === "design" ? counts.fmea + counts.sn
              : p.id === "verification" ? counts.life
              : p.id === "field" ? counts.fracas
              : 0) + toolCount;
            const done = c > 0;
            const Icon = p.icon;
            return (
              <div key={p.id} className={cn("flex items-center gap-3 rounded-md border p-2.5 report-card", done ? p.accentBorder : "border-border")}>
                <div className={cn("w-7 h-7 rounded-md flex items-center justify-center font-bold text-sm tabular-nums shrink-0", done ? p.accentClass : "bg-muted/50", done ? p.accentText : "text-muted-foreground")}>
                  {p.num}
                </div>
                <Icon className={cn("w-4 h-4 shrink-0", done ? p.accentText : "text-muted-foreground/60")} />
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-semibold", done ? "" : "text-muted-foreground")}>{p.label}</p>
                  <p className="text-[10px] font-mono text-muted-foreground">{p.sublabel}</p>
                </div>
                <div className="text-right shrink-0">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {c} {c === 1 ? "artifact" : "artifacts"}
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-muted-foreground/60">— pending</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-8 text-[10px] font-mono text-muted-foreground/70 leading-relaxed">
          Generated {format(new Date(), "MMM d, yyyy 'at' HH:mm")} · This report walks through each Design-for-Reliability lifecycle phase and consolidates all work captured in that phase. Metrics are computed from the underlying analyses; charts reflect parameter values at report-generation time.
        </p>
      </div>
    </div>
  );
}

function ExecutiveSummary({ project, life, rbds, fmeas, fracas }: { project: Project; life: LifeData[]; rbds: Rbd[]; fmeas: Fmea[]; fracas: Fracas[] }) {
  const openFracas = fracas.filter(f => f.status === "open");
  const criticalFracas = fracas.filter(f => f.severity === "critical");
  const allFms = fmeas.flatMap(f => f.failureModes ?? []);
  const highRpn = allFms.filter(fm => fm.rpn >= 100).sort((a, b) => b.rpn - a.rpn).slice(0, 5);
  const lowestSysR = rbds.filter(r => r.systemReliability != null).sort((a, b) => (a.systemReliability ?? 1) - (b.systemReliability ?? 1))[0];
  const avgMttf = life.filter(l => l.mttf).reduce((s, l) => s + (l.mttf ?? 0), 0) / Math.max(1, life.filter(l => l.mttf).length);

  return (
    <section className="print-page space-y-6 pt-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-blue-600 report-section-header">Section 1</p>
        <h2 className="text-3xl font-bold mt-1">Executive Summary</h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 avoid-break">
        <Card className="p-4 report-card">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Avg MTTF (Life Data)</p>
          <p className="text-2xl font-bold text-cyan-600 tabular-nums mt-1">{avgMttf > 0 ? `${avgMttf.toFixed(0)} h` : "—"}</p>
        </Card>
        <Card className="p-4 report-card">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Lowest System R</p>
          <p className="text-2xl font-bold text-blue-600 tabular-nums mt-1">{lowestSysR?.systemReliability != null ? `${(lowestSysR.systemReliability * 100).toFixed(2)}%` : "—"}</p>
          {lowestSysR && <p className="text-[9px] font-mono text-muted-foreground mt-1 truncate">{lowestSysR.name}</p>}
        </Card>
        <Card className="p-4 report-card">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">High-RPN Failure Modes</p>
          <p className="text-2xl font-bold text-amber-600 tabular-nums mt-1">{allFms.filter(fm => fm.rpn >= 100).length}</p>
          <p className="text-[9px] font-mono text-muted-foreground mt-1">of {allFms.length} total</p>
        </Card>
        <Card className="p-4 report-card">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Open / Critical FRACAS</p>
          <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-1">{openFracas.length} / {criticalFracas.length}</p>
          <p className="text-[9px] font-mono text-muted-foreground mt-1">of {fracas.length} total</p>
        </Card>
      </div>

      <Card className="p-5 report-card avoid-break">
        <h3 className="text-sm font-bold uppercase tracking-widest mb-3 text-muted-foreground">Top Risk Items</h3>
        {highRpn.length > 0 ? (
          <ol className="space-y-2">
            {highRpn.map((fm, i) => (
              <li key={fm.id} className="flex items-start gap-3 text-sm">
                <span className="font-mono font-bold text-amber-600 w-6">{i + 1}.</span>
                <div className="flex-1">
                  <p className="font-semibold">{fm.component} — {fm.failureMode}</p>
                  <p className="text-xs text-muted-foreground">{fm.failureEffect}</p>
                </div>
                <span className="font-mono font-bold text-amber-600 tabular-nums shrink-0">RPN {fm.rpn}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground italic">No failure modes with RPN ≥ 100 — no high-risk items currently flagged.</p>
        )}
      </Card>

      {criticalFracas.length > 0 && (
        <Card className="p-5 report-card border-red-300 avoid-break">
          <h3 className="text-sm font-bold uppercase tracking-widest mb-3 text-red-600">Critical FRACAS Reports</h3>
          <ul className="space-y-2">
            {criticalFracas.map(f => (
              <li key={f.id} className="text-sm">
                <span className="font-mono font-bold text-red-600">{f.reportNumber}</span> · {f.title}
                <span className="ml-2 text-xs text-muted-foreground">({f.status})</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <p className="text-xs text-muted-foreground italic">
        Project "{project.name}" comprises {life.length + rbds.length + fmeas.length + fracas.length} reliability artifacts across the five Design-for-Reliability lifecycle phases. The following sections walk through each phase and the work captured in it.
      </p>
    </section>
  );
}

// ─── Per-artifact card renderers ──────────────────────────────────────────────

function LifeDataCard({ ld }: { ld: LifeData }) {
  const curve = buildReliabilityCurve(ld);
  const params = ld.distributionType === "weibull" ? `β=${ld.beta?.toFixed(3) ?? "—"} · η=${ld.eta?.toFixed(0) ?? "—"} h`
    : ld.distributionType === "exponential" ? `λ=${ld.lambda?.toExponential(3) ?? "—"} 1/h`
    : ld.distributionType === "lognormal" ? `μ=${ld.mu?.toFixed(3) ?? "—"} · σ=${ld.sigma?.toFixed(3) ?? "—"}`
    : "—";
  return (
    <Card className="p-5 report-card avoid-break">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-bold">{ld.name}</h3>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {ld.distributionType} · {ld.estimationMethod.toUpperCase()} estimation · {ld.dataPointsCount ?? ld.dataPoints?.length ?? 0} data points
                </p>
              </div>
              <Badge variant="outline" className="text-xs">{ld.distributionType}</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1 space-y-2">
                <div className="rounded-md border border-border bg-muted/30 p-2">
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">Parameters</p>
                  <p className="text-xs font-mono mt-1">{params}</p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-2">
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">MTTF</p>
                  <p className="text-lg font-bold text-cyan-600 tabular-nums">{ld.mttf?.toFixed(0) ?? "—"} h</p>
                </div>
                {ld.reliability90 != null && (
                  <div className="rounded-md border border-border bg-muted/30 p-2">
                    <p className="text-[10px] font-mono text-muted-foreground uppercase">B10 Life</p>
                    <p className="text-lg font-bold text-emerald-600 tabular-nums">{ld.reliability90.toFixed(0)} h</p>
                  </div>
                )}
              </div>
              <div className="md:col-span-2">
                <p className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Reliability R(t)</p>
                {curve.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={curve} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="time" tick={{ fontSize: 10 }} label={{ value: "Time (h)", position: "insideBottom", offset: -3, style: { fontSize: 10 } }} />
                      <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <RechartsTooltip formatter={(v: number) => `${(v * 100).toFixed(2)}%`} />
                      <Line type="monotone" dataKey="reliability" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-xs text-muted-foreground italic py-8 text-center">No fit parameters available — re-run the analysis.</p>
                )}
              </div>
            </div>
          </Card>
  );
}

function RbdCard({ rbd }: { rbd: Rbd }) {
  return (
        <Card className="p-5 report-card report-card-flowing">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-lg font-bold">{rbd.name}</h3>
              {rbd.description && <p className="text-xs text-muted-foreground mt-1">{rbd.description}</p>}
            </div>
            <Badge variant="outline" className="text-xs">{rbd.blocks?.length ?? 0} blocks</Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
            <div className="rounded-md border border-border bg-muted/30 p-2">
              <p className="text-[9px] font-mono text-muted-foreground uppercase">System R</p>
              <p className="text-base font-bold text-blue-600 tabular-nums">{rbd.systemReliability != null ? `${(rbd.systemReliability * 100).toFixed(3)}%` : "—"}</p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-2">
              <p className="text-[9px] font-mono text-muted-foreground uppercase">Availability</p>
              <p className="text-base font-bold text-sky-600 tabular-nums">{rbd.systemAvailability != null ? `${(rbd.systemAvailability * 100).toFixed(3)}%` : "—"}</p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-2">
              <p className="text-[9px] font-mono text-muted-foreground uppercase">System MTTF</p>
              <p className="text-base font-bold text-cyan-600 tabular-nums">{rbd.systemMttf != null ? `${rbd.systemMttf.toFixed(0)} h` : "—"}</p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-2">
              <p className="text-[9px] font-mono text-muted-foreground uppercase">A∞ (steady)</p>
              <p className="text-base font-bold text-emerald-600 tabular-nums">{rbd.steadyStateAvailability != null ? `${(rbd.steadyStateAvailability * 100).toFixed(3)}%` : "—"}</p>
            </div>
          </div>

          {rbd.blocks && rbd.blocks.length > 0 && (
            <div>
              <p className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Block Inventory</p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left font-mono font-semibold py-1.5">Block</th>
                    <th className="text-right font-mono font-semibold py-1.5">R</th>
                    <th className="text-right font-mono font-semibold py-1.5">MTTF (h)</th>
                    <th className="text-right font-mono font-semibold py-1.5">MTTR (h)</th>
                    <th className="text-left font-mono font-semibold py-1.5 pl-3">Distribution</th>
                    <th className="text-left font-mono font-semibold py-1.5 pl-3">Redundancy</th>
                  </tr>
                </thead>
                <tbody>
                  {rbd.blocks.map(b => (
                    <tr key={b.id} className="border-b border-border/40">
                      <td className="py-1.5 font-medium">{b.name}</td>
                      <td className="text-right font-mono tabular-nums">{(b.reliability * 100).toFixed(2)}%</td>
                      <td className="text-right font-mono tabular-nums">{b.mttf != null ? b.mttf.toLocaleString() : "—"}</td>
                      <td className="text-right font-mono tabular-nums">{b.mttr != null ? b.mttr.toLocaleString() : "—"}</td>
                      <td className="pl-3 font-mono">{b.failureDistribution ?? "exp"}</td>
                      <td className="pl-3 font-mono">{b.redundancyType && b.redundancyType !== "none" ? `${b.redundancyType} (${b.kValue ?? 1}/${b.nValue ?? 1})` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
  );
}

function FmeaCard({ study }: { study: Fmea }) {
  const fms = (study.failureModes ?? []).slice().sort((a, b) => b.rpn - a.rpn);
  // Use the same threshold as Executive Summary: RPN ≥ 100 is "high"
  const localHighRpn = fms.filter(fm => fm.rpn >= 100).length;
  const rpnChartData = fms.slice(0, 8).map(fm => ({
    name: `${fm.component.slice(0, 14)}…`,
    rpn: fm.rpn,
    fill: fm.rpn >= 200 ? "#dc2626" : fm.rpn >= 100 ? "#f59e0b" : "#10b981",
  }));
  return (
          <Card className="p-5 report-card report-card-flowing">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-bold">{study.name}</h3>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {study.systemName ?? "—"} · Rev {study.revision ?? "—"} · {study.failureModeCount ?? fms.length} failure modes · Avg RPN {study.averageRpn?.toFixed(1) ?? "—"}
                </p>
              </div>
              <Badge variant="outline" className="text-xs">{localHighRpn} high-RPN (≥100)</Badge>
            </div>

            {rpnChartData.length > 0 && (
              <div className="mb-4">
                <p className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Top RPN Distribution</p>
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={rpnChartData} margin={{ top: 5, right: 10, left: 0, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-25} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <RechartsTooltip />
                    <Bar dataKey="rpn">
                      {rpnChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {fms.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left font-mono font-semibold py-1.5">Component</th>
                    <th className="text-left font-mono font-semibold py-1.5 pl-2">Failure Mode</th>
                    <th className="text-left font-mono font-semibold py-1.5 pl-2">Effect</th>
                    <th className="text-center font-mono font-semibold py-1.5">S</th>
                    <th className="text-center font-mono font-semibold py-1.5">O</th>
                    <th className="text-center font-mono font-semibold py-1.5">D</th>
                    <th className="text-right font-mono font-semibold py-1.5 pr-1">RPN</th>
                  </tr>
                </thead>
                <tbody>
                  {fms.map(fm => (
                    <tr key={fm.id} className="border-b border-border/40 align-top">
                      <td className="py-1.5 font-medium pr-2">{fm.component}</td>
                      <td className="py-1.5 pl-2 pr-2">{fm.failureMode}</td>
                      <td className="py-1.5 pl-2 pr-2 text-muted-foreground">{fm.failureEffect ?? "—"}</td>
                      <td className="py-1.5 text-center font-mono tabular-nums">{fm.severity}</td>
                      <td className="py-1.5 text-center font-mono tabular-nums">{fm.occurrence}</td>
                      <td className="py-1.5 text-center font-mono tabular-nums">{fm.detection}</td>
                      <td className="py-1.5 pr-1 text-right font-mono font-bold tabular-nums" style={{ color: fm.rpn >= 200 ? "#dc2626" : fm.rpn >= 100 ? "#f59e0b" : "inherit" }}>
                        {fm.rpn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-muted-foreground italic">No failure modes captured for this study.</p>
            )}
          </Card>
  );
}

function SnAnalysisCard({ sn }: { sn: SnAnalysis }) {
  const points = (sn.dataPoints ?? []).map(p => ({ ...p, fill: p.runout ? "#0ea5e9" : "#f59e0b" }));
  const failurePoints = points.filter(p => !p.runout);
  const runoutPoints = points.filter(p => p.runout);
  // Knee-point S-N curve: durability stress sd / cycle nd, slope k
  const curveData: { cycles: number; stress: number }[] = [];
  if (sn.k && sn.nd && sn.sd) {
    const Nmin = 1e3;
    const Nmax = sn.cycleLimit ?? 1e7;
    const NSTEPS = 40;
    for (let i = 0; i <= NSTEPS; i++) {
      const lnN = Math.log(Nmin) + (i / NSTEPS) * (Math.log(Nmax) - Math.log(Nmin));
      const N = Math.exp(lnN);
      // S = sd * (nd / N)^(1/k)
      const S = sn.sd * Math.pow(sn.nd / N, 1 / sn.k);
      curveData.push({ cycles: N, stress: S });
    }
  }
  return (
    <Card className="p-5 report-card avoid-break">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold">{sn.name}</h3>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {sn.material ?? "—"} · {sn.method?.toUpperCase() ?? "—"} · {sn.dataPointsCount ?? sn.dataPoints?.length ?? 0} data points
          </p>
          {sn.description && <p className="text-xs text-muted-foreground mt-1">{sn.description}</p>}
        </div>
        <Badge variant="outline" className="text-xs">S-N curve</Badge>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1 space-y-2">
          <div className="rounded-md border border-border bg-muted/30 p-2">
            <p className="text-[10px] font-mono text-muted-foreground uppercase">Slope k</p>
            <p className="text-base font-bold text-amber-600 tabular-nums">{sn.k?.toFixed(3) ?? "—"}</p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-2">
            <p className="text-[10px] font-mono text-muted-foreground uppercase">Endurance Stress (Sd)</p>
            <p className="text-base font-bold text-cyan-600 tabular-nums">{sn.sd?.toFixed(1) ?? "—"} MPa</p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-2">
            <p className="text-[10px] font-mono text-muted-foreground uppercase">Endurance Life (Nd)</p>
            <p className="text-base font-bold text-blue-600 tabular-nums">{sn.nd ? sn.nd.toExponential(2) : "—"} cyc</p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-2 grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] font-mono text-muted-foreground uppercase">Ts</p>
              <p className="text-xs font-mono">{sn.ts?.toFixed(3) ?? "—"}</p>
            </div>
            <div>
              <p className="text-[10px] font-mono text-muted-foreground uppercase">Tn</p>
              <p className="text-xs font-mono">{sn.tn?.toFixed(3) ?? "—"}</p>
            </div>
          </div>
        </div>
        <div className="md:col-span-2">
          <p className="text-[10px] font-mono text-muted-foreground uppercase mb-2">S-N curve · Stress vs Cycles to Failure (log scale)</p>
          {curveData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart margin={{ top: 5, right: 20, left: 5, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  type="number" dataKey="cycles" scale="log" domain={["auto", "auto"]}
                  tick={{ fontSize: 9 }} tickFormatter={v => v >= 1e6 ? `${(v / 1e6).toFixed(0)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : `${v}`}
                  label={{ value: "Cycles N", position: "insideBottom", offset: -5, style: { fontSize: 10 } }}
                />
                <YAxis type="number" dataKey="stress" tick={{ fontSize: 10 }} label={{ value: "Stress (MPa)", angle: -90, position: "insideLeft", style: { fontSize: 10 } }} />
                <ZAxis range={[60, 60]} />
                <RechartsTooltip cursor={{ strokeDasharray: "3 3" }} formatter={(v: number, n: string) => n === "cycles" ? v.toExponential(2) : v.toFixed(1)} />
                <Line
                  type="monotone" data={curveData} dataKey="stress" stroke="#0ea5e9" strokeWidth={2}
                  dot={false} isAnimationActive={false} name="Basquin S-N fit"
                />
                {failurePoints.length > 0 && (
                  <Scatter name="Failures" data={failurePoints.map(p => ({ cycles: p.cycles, stress: p.load }))} fill="#f59e0b" />
                )}
                {runoutPoints.length > 0 && (
                  <Scatter name="Runouts" data={runoutPoints.map(p => ({ cycles: p.cycles, stress: p.load }))} fill="#0ea5e9" shape="triangle" />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-muted-foreground italic py-8 text-center">No S-N fit parameters available.</p>
          )}
          <p className="text-[9px] font-mono text-muted-foreground mt-1">
            Amber = tested-to-failure · Sky = runout (suspended at cycle limit)
          </p>
        </div>
      </div>
    </Card>
  );
}

function KnowledgeDocsSection({ docs }: { docs: KnowledgeDoc[] }) {
  if (docs.length === 0) return null;
  return (
    <section className="print-page space-y-4 pt-4">
      <p className="text-xs font-mono uppercase tracking-widest text-blue-600 report-section-header">Appendix · Reference Library</p>
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 p-4 avoid-break">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-slate-600 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-slate-700 dark:text-slate-300">Project Knowledge Library</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Reference documents, standards, and technical literature attached to this project's knowledge base.
            </p>
          </div>
        </div>
      </div>
      <Card className="p-5 report-card report-card-flowing">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="text-left font-mono font-semibold py-1.5">Document</th>
              <th className="text-left font-mono font-semibold py-1.5 pl-2">Type</th>
              <th className="text-right font-mono font-semibold py-1.5 pr-2">Size</th>
              <th className="text-center font-mono font-semibold py-1.5">Wiki Pages</th>
              <th className="text-left font-mono font-semibold py-1.5 pl-2">Status</th>
              <th className="text-right font-mono font-semibold py-1.5">Added</th>
            </tr>
          </thead>
          <tbody>
            {docs.map(d => (
              <tr key={d.id} className="border-b border-border/40">
                <td className="py-1.5 font-medium pr-2">{d.title}</td>
                <td className="py-1.5 pl-2 font-mono uppercase">{d.fileType}</td>
                <td className="py-1.5 pr-2 text-right font-mono tabular-nums">{d.fileSizeBytes ? `${(d.fileSizeBytes / 1024).toFixed(0)} KB` : "—"}</td>
                <td className="py-1.5 text-center font-mono tabular-nums">{d.wikiPageCount ?? 0}</td>
                <td className="py-1.5 pl-2 font-mono">{d.compilationStatus ?? "—"}</td>
                <td className="py-1.5 text-right font-mono text-muted-foreground">{format(new Date(d.createdAt), "MMM d, yyyy")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

function FracasCard({ r }: { r: Fracas }) {
  return (
            <Card className="p-4 report-card avoid-break">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm">{r.reportNumber}</span>
                  <span className="text-sm font-semibold">{r.title}</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ backgroundColor: `${STATUS_COLORS[r.status] ?? "#94a3b8"}20`, color: STATUS_COLORS[r.status] ?? "#475569" }}>
                  {r.status}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs mb-2">
                <div><span className="font-mono text-muted-foreground">System:</span> {r.system ?? "—"}</div>
                <div><span className="font-mono text-muted-foreground">Subsystem:</span> {r.subsystem ?? "—"}</div>
                <div><span className="font-mono text-muted-foreground">Date:</span> {r.failureDate ?? "—"}</div>
              </div>
              {r.description && <p className="text-xs text-muted-foreground mb-2">{r.description}</p>}
              {r.rootCause && <p className="text-xs"><span className="font-mono font-semibold">Root cause:</span> {r.rootCause}</p>}
              {r.correctiveAction && <p className="text-xs mt-1"><span className="font-mono font-semibold">Action:</span> {r.correctiveAction}</p>}
            </Card>
  );
}

// ─── Phase organization ───────────────────────────────────────────────────────

type PhaseKind = "planning" | "design" | "verification" | "screening" | "field";

const PHASES: {
  id: PhaseKind;
  num: number;
  label: string;
  sublabel: string;
  intent: string;
  artifacts: string;
  accentClass: string;
  accentText: string;
  accentBorder: string;
  icon: typeof Target;
}[] = [
  {
    id: "planning", num: 1, label: "Product Planning", sublabel: "Define · Model · Allocate",
    intent: "Set reliability targets and model the system architecture before hardware exists.",
    artifacts: "Reliability Block Diagrams",
    accentClass: "bg-blue-50 dark:bg-blue-950/20", accentText: "text-blue-700 dark:text-blue-300", accentBorder: "border-blue-200 dark:border-blue-900/60",
    icon: Target,
  },
  {
    id: "design", num: 2, label: "Design & Development", sublabel: "Identify · Understand · Remove",
    intent: "Uncover failure modes, quantify their risk, and engineer them out of the design.",
    artifacts: "FMEA Studies",
    accentClass: "bg-amber-50 dark:bg-amber-950/20", accentText: "text-amber-700 dark:text-amber-300", accentBorder: "border-amber-200 dark:border-amber-900/60",
    icon: ShieldAlert,
  },
  {
    id: "verification", num: 3, label: "Verification & Validation", sublabel: "Plan · Test · Demonstrate",
    intent: "Prove the design meets reliability targets through accelerated tests and life-data fits.",
    artifacts: "Life Data Analyses",
    accentClass: "bg-cyan-50 dark:bg-cyan-950/20", accentText: "text-cyan-700 dark:text-cyan-300", accentBorder: "border-cyan-200 dark:border-cyan-900/60",
    icon: FlaskConical,
  },
  {
    id: "screening", num: 4, label: "Production Screening", sublabel: "Stress · Detect · Reject",
    intent: "Apply environmental stress screening (ESS / HASS) to weed out infant mortality before shipment.",
    artifacts: "ESS / HASS Plans (no artifact captured yet)",
    accentClass: "bg-teal-50 dark:bg-teal-950/20", accentText: "text-teal-700 dark:text-teal-300", accentBorder: "border-teal-200 dark:border-teal-900/60",
    icon: Layers,
  },
  {
    id: "field", num: 5, label: "Field & Deployment", sublabel: "Report · Analyze · Correct",
    intent: "Capture field failures, analyze root cause, drive corrective actions back into the design.",
    artifacts: "FRACAS Reports",
    accentClass: "bg-emerald-50 dark:bg-emerald-950/20", accentText: "text-emerald-700 dark:text-emerald-300", accentBorder: "border-emerald-200 dark:border-emerald-900/60",
    icon: Wrench,
  },
];

function PhaseHeader({ phase, completed, count }: { phase: typeof PHASES[number]; completed: boolean; count: number }) {
  const Icon = phase.icon;
  return (
    <div className={cn("rounded-lg border p-4 avoid-break", phase.accentBorder, phase.accentClass)}>
      <div className="flex items-start gap-3">
        <div className={cn("w-10 h-10 rounded-md bg-white dark:bg-black/30 flex items-center justify-center font-bold text-lg tabular-nums shrink-0", phase.accentText)}>
          {phase.num}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Icon className={cn("w-4 h-4", phase.accentText)} />
            <h2 className={cn("text-xl font-bold", phase.accentText)}>{phase.label}</h2>
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Phase {phase.num} · {phase.sublabel}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{phase.intent}</p>
          <div className="flex items-center gap-3 mt-2">
            {completed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Work completed · {count} {count === 1 ? "artifact" : "artifacts"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                <Circle className="w-3.5 h-3.5" />
                No work captured yet
              </span>
            )}
            <span className="text-[10px] font-mono text-muted-foreground/70">· Tracks: {phase.artifacts}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tool Artifact dispatcher card ────────────────────────────────────────────

const TOOL_META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  "fta":                   { label: "Fault Tree Analysis",       icon: GitFork,       color: "text-amber-600" },
  "alt":                   { label: "Accelerated Life Test",     icon: Thermometer,   color: "text-cyan-600" },
  "halt":                  { label: "HALT",                       icon: Zap,           color: "text-orange-600" },
  "meost":                 { label: "MEOST",                      icon: Layers,        color: "text-teal-600" },
  "stress-strength":       { label: "Stress-Strength Interference", icon: Gauge,      color: "text-blue-600" },
  "maintainability":       { label: "Maintainability Analysis",   icon: Wrench,        color: "text-emerald-600" },
  "risk-matrix":           { label: "Risk Matrix",                icon: LayoutGrid,    color: "text-rose-600" },
  "reliability-growth":    { label: "Reliability Growth (Crow-AMSAA)", icon: TrendingUp, color: "text-sky-600" },
  "reliability-prediction":{ label: "Reliability Prediction (MIL-HDBK-217)", icon: BarChart3, color: "text-indigo-600" },
  "reliability-demo":      { label: "Reliability Demonstration",  icon: FlaskConical,  color: "text-purple-600" },
  "test-planner":          { label: "Test Program Planner",       icon: ClipboardList, color: "text-teal-600" },
  "production-screening":  { label: "Production Screening (ESS/HASS)", icon: Shield,   color: "text-sky-600" },
  "reliability-allocation":{ label: "Reliability Allocation",      icon: Target,        color: "text-blue-600" },
  "monte-carlo":           { label: "Monte Carlo Simulation",      icon: Dices,         color: "text-sky-600" },
  "derating":              { label: "Derating Analysis",           icon: Battery,       color: "text-emerald-600" },
  "tolerance-analysis":    { label: "Tolerance Analysis",          icon: Ruler,         color: "text-amber-600" },
  "sample-size":           { label: "Sample Size Calculator",      icon: Calculator,    color: "text-cyan-600" },
  "burn-in":               { label: "Burn-in Optimizer",           icon: Flame,         color: "text-rose-600" },
  "warranty-mcf":          { label: "Warranty MCF Analysis",       icon: Receipt,       color: "text-teal-600" },
  "rcm":                   { label: "Reliability-Centered Maintenance", icon: ListChecks, color: "text-emerald-600" },
};

function fmt(v: unknown, digits = 3): string {
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  if (Math.abs(v) >= 10000 || (Math.abs(v) < 0.01 && v !== 0)) return v.toExponential(2);
  return v.toFixed(digits);
}

function ToolArtifactSummary({ art }: { art: ToolArtifact }) {
  const r = (art.results ?? {}) as Record<string, unknown>;
  const c = (art.config ?? {}) as Record<string, unknown>;

  const Pair = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex flex-col">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{label}</span>
      <span className="text-sm font-semibold text-foreground">{value}</span>
    </div>
  );

  switch (art.toolType) {
    case "fta": {
      const tree = c.tree as { name?: string } | undefined;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Top Event" value={tree?.name ?? "—"} />
          <Pair label="Top Q (Failure Prob.)" value={fmt(r.topProbability, 4)} />
          <Pair label="Reliability" value={fmt(r.topReliability, 4)} />
          <Pair label="Cut Sets" value={Array.isArray(r.minimalCutSets) ? (r.minimalCutSets as unknown[]).length : "—"} />
        </div>
      );
    }
    case "alt": {
      const model = c.model as string | undefined;
      const modelLabel =
        model === "ipl"           ? "Inverse Power Law" :
        model === "coffin-manson" ? "Coffin-Manson" :
        model === "peck"          ? "Peck (Humidity-Temp)" :
        model === "eyring"        ? "Eyring" :
                                    "Arrhenius";
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Model" value={modelLabel} />
          <Pair label="Acceleration Factor" value={fmt(r.accelerationFactor, 2)} />
          <Pair label="Use-Condition Life" value={fmt(r.lifeAtUse, 1)} />
          <Pair label="Test Failures" value={String((c.common as { failureCount?: string } | undefined)?.failureCount ?? "—")} />
        </div>
      );
    }
    case "halt": {
      const limits = c.limits as { lol?: number; uol?: number; ldl?: number; udl?: number } | undefined;
      const failures = (c.failures as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Lower Op Limit" value={limits?.lol != null ? `${limits.lol}°C` : "—"} />
          <Pair label="Upper Op Limit" value={limits?.uol != null ? `${limits.uol}°C` : "—"} />
          <Pair label="Lower Destruct" value={limits?.ldl != null ? `${limits.ldl}°C` : "—"} />
          <Pair label="Upper Destruct" value={limits?.udl != null ? `${limits.udl}°C` : "—"} />
          <Pair label="Failures Logged" value={failures.length} />
        </div>
      );
    }
    case "meost": {
      const envs = (c.envs as unknown[] | undefined) ?? [];
      const failures = (c.failures as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Environments" value={envs.length} />
          <Pair label="Failures Logged" value={failures.length} />
          <Pair label="Open Issues" value={(failures as { status?: string }[]).filter(f => f.status === "Open").length} />
        </div>
      );
    }
    case "stress-strength": {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Distribution" value={String(c.distType ?? "—")} />
          <Pair label="Reliability R" value={fmt(r.reliability, 4)} />
          <Pair label="Failure Prob." value={fmt(r.unreliability, 4)} />
          <Pair label="Safety Margin" value={fmt(r.safetyMargin, 2)} />
        </div>
      );
    }
    case "maintainability": {
      const comps = (c.components as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Components" value={comps.length} />
          <Pair label="System MTBF (h)" value={fmt(r.systemMtbf, 1)} />
          <Pair label="System MTTR (h)" value={fmt(r.systemMttr, 2)} />
          <Pair label="Availability" value={r.systemAvailability != null ? `${((r.systemAvailability as number) * 100).toFixed(3)}%` : "—"} />
        </div>
      );
    }
    case "risk-matrix": {
      const items = (c.items as { severity?: number; likelihood?: number }[] | undefined) ?? [];
      const high = items.filter(i => (i.severity ?? 0) * (i.likelihood ?? 0) >= 15).length;
      const med = items.filter(i => { const s = (i.severity ?? 0) * (i.likelihood ?? 0); return s >= 8 && s < 15; }).length;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Total Risks" value={items.length} />
          <Pair label="High (S×L ≥ 15)" value={<span className="text-rose-600">{high}</span>} />
          <Pair label="Medium (8–14)" value={<span className="text-amber-600">{med}</span>} />
          <Pair label="Low (&lt; 8)" value={items.length - high - med} />
        </div>
      );
    }
    case "reliability-growth": {
      const ft = (c.failureTimes as string[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Test Time" value={String(c.totalTestTime ?? "—")} />
          <Pair label="MTBF Goal" value={String(c.mtbfGoal ?? "—")} />
          <Pair label="Failures" value={ft.length} />
          <Pair label="Instantaneous MTBF" value={fmt(r.mtbfInstantaneous, 1)} />
          <Pair label="Crow-AMSAA β" value={fmt(r.beta, 3)} />
          <Pair label="Time-to-Goal" value={fmt(r.timeToGoal, 0)} />
        </div>
      );
    }
    case "reliability-prediction": {
      const parts = (c.parts as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Parts Count" value={parts.length} />
          <Pair label="Environment" value={String(c.environment ?? "—").split(" — ")[0]} />
          <Pair label="System λ (FPMH)" value={fmt(r.totalLambdaPer10e6h, 4)} />
          <Pair label="MTBF (h)" value={fmt(r.mtbfHours, 0)} />
        </div>
      );
    }
    case "reliability-demo": {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Mode" value={String(c.mode ?? "—")} />
          <Pair label="MTBF Goal" value={String(c.mtbfGoal ?? "—")} />
          <Pair label="Confidence" value={`${c.confidence ?? "—"}%`} />
          <Pair label="Required Test Time" value={fmt(r.requiredTestTime, 0)} />
          <Pair label="Allowable Failures" value={fmt(r.allowableFailures, 0)} />
        </div>
      );
    }
    case "test-planner":
    case "production-screening": {
      const state = c.state as Record<string, unknown> | undefined;
      const keys = state ? Object.keys(state) : [];
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Pair label="Plan Parameters" value={`${keys.length} fields configured`} />
          {state && keys.slice(0, 3).map(k => (
            <Pair key={k} label={k} value={typeof state[k] === "object" ? "—" : String(state[k] ?? "—")} />
          ))}
        </div>
      );
    }
    case "reliability-allocation": {
      const subs = (c.subs as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="System Target R" value={String(c.systemR ?? "—")} />
          <Pair label="Mission Time" value={String(c.missionT ?? "—")} />
          <Pair label="Method" value={String(c.method ?? "—")} />
          <Pair label="Subsystems" value={subs.length} />
          <Pair label="System λ" value={fmt(r.sysLambda, 5)} />
        </div>
      );
    }
    case "monte-carlo": {
      const comps = (c.comps as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Structure" value={String(c.structure ?? "—")} />
          <Pair label="Components" value={comps.length} />
          <Pair label="Trials" value={String(c.trials ?? "—")} />
          <Pair label="Reliability" value={fmt(r.reliability, 4)} />
          <Pair label="MTTF" value={fmt(r.mttf, 1)} />
          <Pair label="B10 (P10)" value={fmt(r.p10, 1)} />
        </div>
      );
    }
    case "derating": {
      const parts = (c.parts as unknown[] | undefined) ?? [];
      const passCount = typeof r.passCount === "number" ? r.passCount : 0;
      const failCount = typeof r.failCount === "number" ? r.failCount : 0;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Standard" value={String(c.standard ?? "—")} />
          <Pair label="Parts Reviewed" value={parts.length} />
          <Pair label="Pass" value={<span className="text-emerald-600">{passCount}</span>} />
          <Pair label="Fail" value={<span className="text-rose-600">{failCount}</span>} />
        </div>
      );
    }
    case "tolerance-analysis": {
      const contribs = (c.contribs as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Target" value={String(c.target ?? "—")} />
          <Pair label="Spec (LSL / USL)" value={`${c.lsl ?? "—"} / ${c.usl ?? "—"}`} />
          <Pair label="Contributors" value={contribs.length} />
          <Pair label="Cpk" value={fmt(r.cpk, 3)} />
          <Pair label="Yield" value={r.yieldPct != null ? `${(r.yieldPct as number).toFixed(2)}%` : "—"} />
          <Pair label="PPM Defective" value={fmt(r.ppmDefect, 0)} />
        </div>
      );
    }
    case "sample-size": {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Mode" value={String(c.mode ?? "—")} />
          <Pair label="Confidence" value={`${c.confidence ?? "—"}%`} />
          <Pair label="Reliability" value={String(c.reliability ?? "—")} />
          <Pair label={String(r.label ?? "Result")} value={fmt(r.primary, 2)} />
        </div>
      );
    }
    case "burn-in": {
      const savings = typeof r.savings === "number" ? r.savings : 0;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Initial DPU" value={String(c.dpu0 ?? "—")} />
          <Pair label="Weibull β / η" value={`${c.beta ?? "—"} / ${c.eta ?? "—"}`} />
          <Pair label="Optimal Burn-in (h)" value={fmt(r.bestT, 1)} />
          <Pair label="Best Cost / Unit" value={fmt(r.bestCost, 2)} />
          <Pair label="Survivors @ Optimum" value={r.survivingPctAtBest != null ? `${(r.survivingPctAtBest as number).toFixed(2)}%` : "—"} />
          <Pair label="Savings vs. None" value={<span className={savings > 0 ? "text-emerald-600" : "text-rose-600"}>{fmt(savings, 2)}</span>} />
        </div>
      );
    }
    case "warranty-mcf": {
      const units = (c.units as unknown[] | undefined) ?? [];
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Units Tracked" value={units.length} />
          <Pair label="Units Shipped" value={String(c.unitsShipped ?? "—")} />
          <Pair label="Total Events" value={String(r.totalEvents ?? "—")} />
          <Pair label="Final MCF" value={fmt(r.finalMcf, 4)} />
          <Pair label="NHPP β" value={fmt(r.beta, 3)} />
          <Pair label="Expected Cost" value={fmt(r.expectedCost, 0)} />
        </div>
      );
    }
    case "rcm": {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Pair label="Items" value={String(r.totalItems ?? "—")} />
          <Pair label="On-Condition" value={<span className="text-emerald-600">{String(r.onCondition ?? 0)}</span>} />
          <Pair label="Scheduled" value={<span className="text-blue-600">{String(r.scheduled ?? 0)}</span>} />
          <Pair label="Failure-Finding" value={<span className="text-amber-600">{String(r.failureFinding ?? 0)}</span>} />
          <Pair label="Run-to-Failure" value={String(r.runToFailure ?? 0)} />
          <Pair label="Redesign" value={<span className="text-rose-600">{String(r.redesign ?? 0)}</span>} />
        </div>
      );
    }
    default:
      return <p className="text-xs text-muted-foreground font-mono">No summary renderer for {art.toolType}</p>;
  }
}

function ToolArtifactCard({ art }: { art: ToolArtifact }) {
  const meta = TOOL_META[art.toolType] ?? { label: art.toolType, icon: FileText, color: "text-muted-foreground" };
  const Icon = meta.icon;
  return (
    <Card className="p-5 report-card avoid-break">
      <div className="flex items-start justify-between gap-3 mb-3 pb-3 border-b border-border">
        <div className="flex items-start gap-3">
          <Icon className={cn("w-5 h-5 mt-0.5 shrink-0", meta.color)} />
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{meta.label}</p>
            <h4 className="text-base font-bold text-foreground">{art.name}</h4>
            {art.description && <p className="text-xs text-muted-foreground mt-0.5">{art.description}</p>}
          </div>
        </div>
        <Badge variant="outline" className="font-mono text-[10px] shrink-0">
          {format(new Date(art.updatedAt), "yyyy-MM-dd")}
        </Badge>
      </div>
      <ToolArtifactSummary art={art} />
    </Card>
  );
}

const PHASE_TOOL_TYPES: Record<string, string[]> = {
  planning:   ["reliability-prediction", "reliability-allocation", "monte-carlo"],
  design:     ["fta", "stress-strength", "maintainability", "risk-matrix", "derating", "tolerance-analysis"],
  vv:         ["alt", "halt", "meost", "test-planner", "reliability-demo", "reliability-growth", "sample-size"],
  screening:  ["production-screening", "burn-in"],
  field:      ["warranty-mcf", "rcm"],
};

function PhaseSection({ phase, children, count }: { phase: typeof PHASES[number]; children: React.ReactNode; count: number }) {
  const completed = count > 0;
  return (
    <section className="print-page space-y-4 pt-4">
      <p className="text-xs font-mono uppercase tracking-widest text-blue-600 report-section-header">
        Section {phase.num + 1} · Lifecycle Phase {phase.num}
      </p>
      <PhaseHeader phase={phase} completed={completed} count={count} />
      {completed ? (
        <div className="space-y-4">{children}</div>
      ) : (
        <Card className="p-6 report-card avoid-break border-dashed">
          <div className="flex items-start gap-3">
            <MinusCircle className="w-5 h-5 text-muted-foreground/50 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-muted-foreground">No artifacts captured for this phase yet.</p>
              <p className="text-xs text-muted-foreground/80 mt-1">
                {phase.id === "screening"
                  ? "Production screening (ESS / HASS) is not yet tracked as a first-class artifact in ReliaSuite. Document any screening regimens in the project knowledge base for now."
                  : `Add a ${phase.artifacts.toLowerCase()} artifact to populate this section of the report.`}
              </p>
            </div>
          </div>
        </Card>
      )}
    </section>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

function ReportContent({ projectId }: { projectId: number }) {
  const [project, setProject] = useState<Project | null>(null);
  const [life, setLife] = useState<LifeData[]>([]);
  const [rbds, setRbds] = useState<Rbd[]>([]);
  const [fmeas, setFmeas] = useState<Fmea[]>([]);
  const [fracas, setFracas] = useState<Fracas[]>([]);
  const [snAnalyses, setSnAnalyses] = useState<SnAnalysis[]>([]);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [toolArts, setToolArts] = useState<ToolArtifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [p, lAll, rAll, fAll, frAll, snAll, dAll, taAll] = await Promise.all([
          getJson<Project>(`${API_BASE}/projects/${projectId}`),
          getJson<LifeData[]>(`${API_BASE}/life-data`),
          getJson<Rbd[]>(`${API_BASE}/rbd`),
          getJson<Fmea[]>(`${API_BASE}/fmea`),
          getJson<Fracas[]>(`${API_BASE}/fracas`),
          getJson<SnAnalysis[]>(`${API_BASE}/sn-analysis`).catch(() => [] as SnAnalysis[]),
          getJson<KnowledgeDoc[]>(`${API_BASE}/knowledge-docs?projectId=${projectId}&scope=all`).catch(() => [] as KnowledgeDoc[]),
          getJson<ToolArtifact[]>(`${API_BASE}/tool-artifacts?projectId=${projectId}`).catch(() => [] as ToolArtifact[]),
        ]);
        if (cancelled) return;
        // Filter by project on the client (server endpoints currently return all).
        // For S-N and knowledge docs, also include rows with projectId === null (project-agnostic library items).
        const lFiltered = lAll.filter(x => x.projectId === projectId);
        const rFiltered = rAll.filter(x => x.projectId === projectId);
        const fFiltered = fAll.filter(x => x.projectId === projectId);
        const frFiltered = frAll.filter(x => x.projectId === projectId);
        const snFiltered = snAll.filter(x => x.projectId === projectId || x.projectId == null);
        const dFiltered = dAll.filter(x => x.projectId === projectId || x.projectId == null);

        // Hydrate detail data (failure modes, life-data points, rbd blocks, S-N data points)
        const [lDetailed, rDetailed, fDetailed, snDetailed] = await Promise.all([
          Promise.all(lFiltered.map(l => getJson<LifeData>(`${API_BASE}/life-data/${l.id}`).catch(() => l))),
          Promise.all(rFiltered.map(r => getJson<Rbd>(`${API_BASE}/rbd/${r.id}`).catch(() => r))),
          Promise.all(fFiltered.map(f => getJson<Fmea>(`${API_BASE}/fmea/${f.id}`).catch(() => f))),
          Promise.all(snFiltered.map(s => getJson<SnAnalysis>(`${API_BASE}/sn-analysis/${s.id}`).catch(() => s))),
        ]);
        if (cancelled) return;
        setProject(p);
        setLife(lDetailed);
        setRbds(rDetailed);
        setFmeas(fDetailed);
        setFracas(frFiltered);
        setSnAnalyses(snDetailed);
        setDocs(dFiltered);
        setToolArts(taAll);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load report data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [projectId]);

  const toolsByPhase = useMemo(() => {
    const map: Record<string, ToolArtifact[]> = { planning: [], design: [], vv: [], screening: [], field: [] };
    for (const ph of Object.keys(PHASE_TOOL_TYPES)) {
      map[ph] = toolArts.filter(a => PHASE_TOOL_TYPES[ph].includes(a.toolType));
    }
    return map;
  }, [toolArts]);

  const counts = useMemo(() => ({
    life: life.length, rbd: rbds.length, fmea: fmeas.length, fracas: fracas.length,
    sn: snAnalyses.length, docs: docs.length, tools: toolArts.length,
  }), [life.length, rbds.length, fmeas.length, fracas.length, snAnalyses.length, docs.length, toolArts.length]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm font-mono text-muted-foreground">Compiling project report…</p>
      </div>
    );
  }
  if (error || !project) {
    return (
      <div className="py-20 text-center">
        <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">{error ?? "Project not found"}</p>
      </div>
    );
  }

  return (
    <div className="report-shell max-w-[8.5in] mx-auto space-y-6">
      {/* Toolbar (hidden on print) */}
      <div className="no-print sticky top-0 z-10 -mx-4 px-4 py-3 bg-background/95 backdrop-blur border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/projects/${projectId}`} className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Project Report · Storyboard</p>
            <p className="text-sm font-bold">{project.name}</p>
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow transition-colors"
        >
          <Printer className="w-4 h-4" />
          Print / Save as PDF
        </button>
      </div>

      <CoverPage project={project} counts={counts} toolsByPhase={toolsByPhase} />
      <ExecutiveSummary project={project} life={life} rbds={rbds} fmeas={fmeas} fracas={fracas} />

      {/* Phase 1 — Product Planning (RBDs + Reliability Prediction) */}
      <PhaseSection phase={PHASES[0]} count={rbds.length + toolsByPhase.planning.length}>
        {rbds.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-blue-700 dark:text-blue-400 flex items-center gap-2">
              <GitMerge className="w-3.5 h-3.5" /> Reliability Block Diagrams (RBD)
            </h3>
            {rbds.map(rbd => <RbdCard key={rbd.id} rbd={rbd} />)}
          </>
        )}
        {toolsByPhase.planning.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-indigo-700 dark:text-indigo-400 flex items-center gap-2 mt-4">
              <BarChart3 className="w-3.5 h-3.5" /> Reliability Predictions
            </h3>
            {toolsByPhase.planning.map(a => <ToolArtifactCard key={a.id} art={a} />)}
          </>
        )}
      </PhaseSection>

      {/* Phase 2 — Design & Development (FMEAs + S-N + FTA + Stress-Strength + Maint + Risk) */}
      <PhaseSection phase={PHASES[1]} count={fmeas.length + snAnalyses.length + toolsByPhase.design.length}>
        {fmeas.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5" /> FMEA Studies — Risk Identification
            </h3>
            {fmeas.map(study => <FmeaCard key={study.id} study={study} />)}
          </>
        )}
        {snAnalyses.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 flex items-center gap-2 mt-4">
              <TrendingDown className="w-3.5 h-3.5" /> S-N Fatigue Analyses — Stress vs Life
            </h3>
            {snAnalyses.map(sn => <SnAnalysisCard key={sn.id} sn={sn} />)}
          </>
        )}
        {toolsByPhase.design.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 flex items-center gap-2 mt-4">
              <GitFork className="w-3.5 h-3.5" /> Design Analyses — FTA · Stress-Strength · Maintainability · Risk
            </h3>
            {toolsByPhase.design.map(a => <ToolArtifactCard key={a.id} art={a} />)}
          </>
        )}
      </PhaseSection>

      {/* Phase 3 — Verification & Validation (Life Data + ALT/HALT/MEOST/Test/Demo/Growth) */}
      <PhaseSection phase={PHASES[2]} count={life.length + toolsByPhase.vv.length}>
        {life.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-cyan-700 dark:text-cyan-400 flex items-center gap-2">
              <LineChartIcon className="w-3.5 h-3.5" /> Life Data Analyses (Weibull / Lognormal / Exponential)
            </h3>
            {life.map(ld => <LifeDataCard key={ld.id} ld={ld} />)}
          </>
        )}
        {toolsByPhase.vv.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-cyan-700 dark:text-cyan-400 flex items-center gap-2 mt-4">
              <FlaskConical className="w-3.5 h-3.5" /> Test & Demonstration — ALT · HALT · MEOST · Demo · Growth · Planner
            </h3>
            {toolsByPhase.vv.map(a => <ToolArtifactCard key={a.id} art={a} />)}
          </>
        )}
      </PhaseSection>

      {/* Phase 4 — Production Screening (ESS / HASS) */}
      <PhaseSection phase={PHASES[3]} count={toolsByPhase.screening.length}>
        {toolsByPhase.screening.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-sky-700 dark:text-sky-400 flex items-center gap-2">
              <Shield className="w-3.5 h-3.5" /> Production Screening Plans (ESS / HASS)
            </h3>
            {toolsByPhase.screening.map(a => <ToolArtifactCard key={a.id} art={a} />)}
          </>
        )}
      </PhaseSection>

      {/* Phase 5 — Field & Deployment (FRACAS + field tools) */}
      <PhaseSection phase={PHASES[4]} count={fracas.length + toolsByPhase.field.length}>
        {fracas.length > 0 && (
          <h3 className="text-xs font-mono uppercase tracking-widest text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" /> FRACAS — Failure Reports & Corrective Actions
          </h3>
        )}
        {(["critical", "high", "medium", "low"] as const).map(sev => {
          const list = fracas.filter(r => r.severity === sev);
          if (list.length === 0) return null;
          return (
            <div key={sev} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: SEVERITY_COLORS[sev] }}>
                {sev} severity ({list.length})
              </h3>
              {list.map(r => <FracasCard key={r.id} r={r} />)}
            </div>
          );
        })}
        {toolsByPhase.field.length > 0 && (
          <>
            <h3 className="text-xs font-mono uppercase tracking-widest text-blue-700 dark:text-blue-400 flex items-center gap-2 mt-4">
              <FlaskConical className="w-3.5 h-3.5" /> Field Reliability Tools
            </h3>
            {toolsByPhase.field.map(a => <ToolArtifactCard key={a.id} art={a} />)}
          </>
        )}
      </PhaseSection>

      {/* Appendix — Knowledge Library */}
      <KnowledgeDocsSection docs={docs} />

      {counts.life + counts.rbd + counts.fmea + counts.fracas + counts.sn + counts.docs + counts.tools === 0 && (
        <Card className="p-12 text-center report-card avoid-break">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            No reliability artifacts have been added to this project yet. Add a Life Data analysis, RBD diagram, FMEA study, S-N analysis, or FRACAS report to populate the report.
          </p>
        </Card>
      )}

      <footer className="no-print pt-8 pb-12 text-center text-xs text-muted-foreground font-mono border-t border-border">
        End of report · Generated by ReliaSuite
      </footer>
    </div>
  );
}

export default function ProjectReport() {
  const [, params] = useRoute("/projects/:id/report");
  const projectId = Number(params?.id);

  return (
    <Layout>
      <style>{PRINT_CSS}</style>
      {Number.isFinite(projectId) && projectId > 0
        ? <ReportContent projectId={projectId} />
        : <div className="p-8 font-mono text-muted-foreground">Invalid project id</div>}
    </Layout>
  );
}
