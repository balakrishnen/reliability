import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell, ReferenceLine, LabelList,
} from "recharts";
import { Wrench, Plus, Trash2, Calculator, BarChart3, CheckCircle } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { FieldBanner } from "@/components/dfr-dd-banner";

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "ui-monospace, monospace",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "ui-monospace, monospace", fill: "hsl(var(--muted-foreground))" };

interface Component {
  id: string;
  name: string;
  failureRate: string;
  mttr: string;
  quantity: string;
}

interface MaintResult {
  systemMtbf: number;
  systemMttf: number;
  systemMttr: number;
  systemAvailability: number;
  systemUnavailability: number;
  totalFailureRate: number;
  annualFailures: number;
  downtimePerYear: number;
  uptimePerYear: number;
  componentDetails: Array<{
    name: string; quantity: number; lambda: number; mttr: number; mtbf: number; contribution: number; availability: number;
  }>;
}

function fmt(v: number, d = 2): string {
  if (!isFinite(v)) return "∞";
  if (v >= 1e6) return v.toExponential(2);
  return v.toFixed(d);
}

function fmtRate(v: number): string {
  if (v === 0) return "0";
  if (v < 1e-6) return v.toExponential(2);
  return v.toFixed(7);
}

function availColor(a: number): string {
  if (a >= 0.999) return "#22c55e";
  if (a >= 0.99)  return "#06b6d4";
  if (a >= 0.95)  return "#f59e0b";
  return "#ef4444";
}

function contribColor(c: number): string {
  if (c > 40) return "#ef4444";
  if (c > 20) return "#f59e0b";
  return "hsl(207,90%,50%)";
}

export default function Maintainability() {
  const { toast } = useToast();
  const [components, setComponents] = useState<Component[]>([
    { id: "1", name: "Motor Assembly",  failureRate: "0.0001",  mttr: "4", quantity: "1" },
    { id: "2", name: "Control Board",   failureRate: "0.00005", mttr: "8", quantity: "2" },
    { id: "3", name: "Sensor Module",   failureRate: "0.00008", mttr: "2", quantity: "3" },
    { id: "4", name: "Pump Seal",       failureRate: "0.00015", mttr: "6", quantity: "1" },
    { id: "5", name: "Door Latch",      failureRate: "0.00003", mttr: "1", quantity: "1" },
  ]);
  const [result, setResult] = useState<MaintResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeChart, setActiveChart] = useState<"mtbf" | "avail" | "contrib">("contrib");

  const addComponent = () => {
    setComponents(prev => [...prev, {
      id: crypto.randomUUID(),
      name: "New Component",
      failureRate: "0.0001",
      mttr: "4",
      quantity: "1",
    }]);
  };

  const removeComponent = (id: string) => {
    if (components.length <= 1) return;
    setComponents(prev => prev.filter(c => c.id !== id));
  };

  const update = (id: string, field: keyof Omit<Component, "id">, val: string) => {
    setComponents(prev => prev.map(c => c.id === id ? { ...c, [field]: val } : c));
  };

  const calculate = async () => {
    for (const c of components) {
      if (isNaN(parseFloat(c.failureRate)) || parseFloat(c.failureRate) < 0) {
        toast({ title: "Invalid input", description: `Failure rate for "${c.name}" must be ≥ 0.`, variant: "destructive" }); return;
      }
      if (isNaN(parseFloat(c.mttr)) || parseFloat(c.mttr) < 0) {
        toast({ title: "Invalid input", description: `MTTR for "${c.name}" must be ≥ 0.`, variant: "destructive" }); return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/maintainability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ components: components.map(c => ({ name: c.name, failureRate: parseFloat(c.failureRate), mttr: parseFloat(c.mttr), quantity: parseInt(c.quantity) })) }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message);
      }
      setResult(await res.json());
    } catch (e: any) {
      toast({ title: "Calculation failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data
  const mtbfChartData = result
    ? [...result.componentDetails]
        .sort((a, b) => a.mtbf - b.mtbf)
        .map(cd => ({
          name: cd.quantity > 1 ? `${cd.name} ×${cd.quantity}` : cd.name,
          mtbfYrs: parseFloat((cd.mtbf / 8760).toFixed(2)),
          rawMtbf: cd.mtbf,
        }))
    : [];

  const availChartData = result
    ? [...result.componentDetails]
        .sort((a, b) => a.availability - b.availability)
        .map(cd => ({
          name: cd.quantity > 1 ? `${cd.name} ×${cd.quantity}` : cd.name,
          availability: parseFloat((cd.availability * 100).toFixed(4)),
        }))
    : [];

  const contribChartData = result
    ? [...result.componentDetails]
        .sort((a, b) => b.contribution - a.contribution)
        .map(cd => ({
          name: cd.quantity > 1 ? `${cd.name} ×${cd.quantity}` : cd.name,
          contribution: parseFloat(cd.contribution.toFixed(1)),
        }))
    : [];

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <FieldBanner activeHref="/maintainability" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="maintainability"
            toolLabel="Maintainability"
            getCurrentSnapshot={() => ({
              config: { components },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { components?: Component[] };
              if (c.components) setComponents(c.components);
              setResult((art.results as unknown as MaintResult | null) ?? null);
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Wrench className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Maintainability & Availability</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §V.C</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">
              System MTBF · MTTR · Availability — series reliability model with component-level breakdown
            </p>
          </div>
          <Button onClick={calculate} disabled={loading} size="lg">
            <Calculator className="w-4 h-4 mr-2" />
            {loading ? "Calculating…" : "Calculate"}
          </Button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* ── Inputs ────────────────────────────────────────────────── */}
          <Card className="p-5 border-border/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Wrench className="w-4 h-4 text-primary" /> System Components
              </h2>
              <Button size="sm" variant="outline" onClick={addComponent}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add
              </Button>
            </div>
            <div className="space-y-1 mb-2">
              <div className="grid grid-cols-12 text-xs font-mono text-muted-foreground uppercase px-1">
                <span className="col-span-4">Component</span>
                <span className="col-span-3 text-center">λ (fail/hr)</span>
                <span className="col-span-2 text-center">MTTR (h)</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-1" />
              </div>
            </div>
            <div className="space-y-2">
              {components.map(c => (
                <div key={c.id} className="grid grid-cols-12 items-center gap-1">
                  <Input className="col-span-4 font-mono text-xs h-8" value={c.name}
                    onChange={e => update(c.id, "name", e.target.value)} />
                  <Input className="col-span-3 font-mono text-xs h-8 text-center" value={c.failureRate}
                    onChange={e => update(c.id, "failureRate", e.target.value)} placeholder="0.0001" />
                  <Input className="col-span-2 font-mono text-xs h-8 text-center" value={c.mttr}
                    onChange={e => update(c.id, "mttr", e.target.value)} placeholder="4" />
                  <Input className="col-span-2 font-mono text-xs h-8 text-center" type="number" min={1}
                    value={c.quantity} onChange={e => update(c.id, "quantity", e.target.value)} />
                  <button onClick={() => removeComponent(c.id)} disabled={components.length <= 1}
                    className="col-span-1 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-30 flex justify-center">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              λ = failure rate in failures/hour · MTTR = mean time to repair in hours
            </p>
          </Card>

          {/* ── Results ─────────────────────────────────────────────── */}
          <div className="space-y-4">
            {result ? (
              <>
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-primary" /> System Availability
                  </h2>
                  <div className="text-center p-5 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
                      Inherent Availability (Ai)
                    </div>
                    <div className={cn("text-5xl font-bold font-mono mb-1",
                      result.systemAvailability >= 0.999 ? "text-emerald-500"
                        : result.systemAvailability >= 0.99 ? "text-amber-500"
                        : "text-red-500"
                    )}>
                      {(result.systemAvailability * 100).toFixed(3)}%
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2.5 mt-3">
                      <div
                        className={cn("h-2.5 rounded-full transition-all",
                          result.systemAvailability >= 0.999 ? "bg-emerald-500"
                            : result.systemAvailability >= 0.99 ? "bg-amber-500"
                            : "bg-red-500"
                        )}
                        style={{ width: `${result.systemAvailability * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Metric label="System MTBF"    value={`${fmt(result.systemMtbf / 8760, 2)} yr`} sub={`${fmt(result.systemMtbf, 0)} hrs`}     accent="blue" />
                    <Metric label="System MTTR"    value={`${fmt(result.systemMttr, 1)} hrs`}        sub="Weighted avg repair time"                 accent="amber" />
                    <Metric label="Annual Failures" value={fmt(result.annualFailures, 2)}            sub="Expected failures/year"                   accent={result.annualFailures < 1 ? "emerald" : "red"} />
                    <Metric label="Downtime/Year"  value={`${fmt(result.downtimePerYear, 1)} hrs`}   sub={`${fmt(result.uptimePerYear, 1)} hrs uptime`} accent={result.downtimePerYear < 8 ? "emerald" : "amber"} />
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[300px]">
                <Wrench className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">
                  Enter system components with failure rates and repair times, then click Calculate.
                </p>
              </Card>
            )}
          </div>
        </div>

        {/* ── Component Charts ───────────────────────────────────────── */}
        {result && (
          <div className="space-y-4">
            {/* Chart type selector */}
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm">Component Analysis</span>
              <div className="flex gap-1 ml-auto">
                {(["contrib", "mtbf", "avail"] as const).map(tab => (
                  <button key={tab} onClick={() => setActiveChart(tab)}
                    className={cn(
                      "px-3 py-1 rounded-md text-xs font-mono font-semibold transition-colors",
                      activeChart === tab
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
                    )}>
                    {tab === "contrib" ? "Failure Contribution %" : tab === "mtbf" ? "MTBF (yrs)" : "Availability %"}
                  </button>
                ))}
              </div>
            </div>

            <Card className="p-5 border-border/50">
              {activeChart === "contrib" && (
                <>
                  <p className="text-xs text-muted-foreground font-mono mb-4">
                    Each component's share of total system failures — highest first
                  </p>
                  <ResponsiveContainer width="100%" height={40 + result.componentDetails.length * 52}>
                    <BarChart data={contribChartData} layout="vertical" margin={{ top: 4, right: 60, bottom: 4, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={AXIS_STYLE} domain={[0, 100]}
                        label={{ value: "% of Failures", position: "insideRight", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace,monospace" }} />
                      <YAxis type="category" dataKey="name" tick={AXIS_STYLE} width={140} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`${v}%`, "Contribution"]} />
                      <Bar dataKey="contribution" radius={[0, 4, 4, 0]}>
                        {contribChartData.map((d, i) => (
                          <Cell key={i} fill={contribColor(d.contribution)} />
                        ))}
                        <LabelList dataKey="contribution" position="right" style={AXIS_STYLE} formatter={(v: any) => `${v}%`} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </>
              )}

              {activeChart === "mtbf" && (
                <>
                  <p className="text-xs text-muted-foreground font-mono mb-4">
                    Mean Time Between Failures per component — longer is better
                  </p>
                  <ResponsiveContainer width="100%" height={40 + result.componentDetails.length * 52}>
                    <BarChart data={mtbfChartData} layout="vertical" margin={{ top: 4, right: 70, bottom: 4, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={AXIS_STYLE}
                        label={{ value: "MTBF (years)", position: "insideRight", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace,monospace" }} />
                      <YAxis type="category" dataKey="name" tick={AXIS_STYLE} width={140} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE}
                        formatter={(v: any, _: any, p: any) => [`${v} yrs (${p.payload.rawMtbf.toFixed(0)} hrs)`, "MTBF"]} />
                      <Bar dataKey="mtbfYrs" radius={[0, 4, 4, 0]} fill="hsl(207,90%,50%)">
                        <LabelList dataKey="mtbfYrs" position="right" style={AXIS_STYLE} formatter={(v: any) => `${v} yr`} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </>
              )}

              {activeChart === "avail" && (
                <>
                  <p className="text-xs text-muted-foreground font-mono mb-4">
                    Individual component availability — lower availability components drag down system Ai
                  </p>
                  <ResponsiveContainer width="100%" height={40 + result.componentDetails.length * 52}>
                    <BarChart data={availChartData} layout="vertical" margin={{ top: 4, right: 70, bottom: 4, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={AXIS_STYLE} domain={[Math.floor(Math.min(...availChartData.map(d => d.availability)) * 10) / 10, 100]}
                        label={{ value: "Availability (%)", position: "insideRight", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace,monospace" }} />
                      <YAxis type="category" dataKey="name" tick={AXIS_STYLE} width={140} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`${v}%`, "Availability"]} />
                      <ReferenceLine x={result.systemAvailability * 100} stroke="hsl(var(--primary))" strokeDasharray="5 3"
                        label={{ value: "System Ai", position: "top", fontSize: 10, fill: "hsl(var(--primary))", fontFamily: "ui-monospace,monospace" }} />
                      <Bar dataKey="availability" radius={[0, 4, 4, 0]}>
                        {availChartData.map((d, i) => (
                          <Cell key={i} fill={availColor(d.availability / 100)} />
                        ))}
                        <LabelList dataKey="availability" position="right" style={AXIS_STYLE} formatter={(v: any) => `${v}%`} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </>
              )}
            </Card>

            {/* Detail table */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-3 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> Component Detail Table
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono min-w-[640px]">
                  <thead>
                    <tr className="border-b border-border/50 text-muted-foreground uppercase text-[10px] tracking-wide">
                      <th className="text-left pb-2 pr-3">Component</th>
                      <th className="text-center pb-2 px-3">Qty</th>
                      <th className="text-right pb-2 px-3">λ (f/hr)</th>
                      <th className="text-right pb-2 px-3">MTTR</th>
                      <th className="text-right pb-2 px-3">MTBF</th>
                      <th className="text-right pb-2 px-3">Availability</th>
                      <th className="text-right pb-2 pl-3">Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {[...result.componentDetails].sort((a, b) => b.contribution - a.contribution).map(cd => (
                      <tr key={cd.name} className="hover:bg-secondary/10 transition-colors">
                        <td className="py-2 pr-3 font-semibold text-foreground">
                          {cd.name}{cd.quantity > 1 ? ` ×${cd.quantity}` : ""}
                        </td>
                        <td className="py-2 px-3 text-center text-muted-foreground">{cd.quantity}</td>
                        <td className="py-2 px-3 text-right text-muted-foreground">{fmtRate(cd.lambda)}</td>
                        <td className="py-2 px-3 text-right text-muted-foreground">{cd.mttr}h</td>
                        <td className="py-2 px-3 text-right">
                          {cd.mtbf >= 8760 ? `${(cd.mtbf / 8760).toFixed(1)} yr` : `${cd.mtbf.toFixed(0)} hr`}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span className="font-bold" style={{ color: availColor(cd.availability) }}>
                            {(cd.availability * 100).toFixed(3)}%
                          </span>
                        </td>
                        <td className="py-2 pl-3 text-right">
                          <span className="font-bold" style={{ color: contribColor(cd.contribution) }}>
                            {cd.contribution.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}

function Metric({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  const col: Record<string, string> = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    blue:    "text-blue-600 dark:text-blue-400",
    amber:   "text-amber-600 dark:text-amber-400",
    red:     "text-red-600 dark:text-red-400",
  };
  return (
    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
      <div className="text-xs text-muted-foreground font-mono mb-1">{label}</div>
      <div className={cn("text-lg font-bold font-mono", col[accent] ?? "")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{sub}</div>
    </div>
  );
}
