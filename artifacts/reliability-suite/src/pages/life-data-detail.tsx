import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useGetLifeDataAnalysis } from "@workspace/api-client-react";
import { useLifeDataMutations } from "@/hooks/use-life-data";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, ScatterChart, Scatter, ReferenceLine, ComposedChart,
} from "recharts";
import { Calculator, Save, Plus, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const TABS = ["Data Sheet", "Reliability R(t)", "Failure Rate h(t)", "PDF f(t)", "Probability Plot", "B-Lives"];

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "JetBrains Mono",
  fontSize: "12px",
};

const AXIS_STYLE = { fontSize: 11, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" };

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-full flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-xl">
      {label}
    </div>
  );
}

function ParamBox({ label, value, unit }: { label: string; value?: number | null; unit?: string }) {
  if (value == null) return null;
  return (
    <div className="bg-secondary/20 rounded-lg p-3 border border-border/30">
      <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider mb-1">{label}</div>
      <div className="font-mono font-bold text-foreground text-lg">
        {value >= 10000 ? value.toExponential(3) : value.toFixed(value < 1 ? 6 : 2)}
        {unit && <span className="text-xs text-muted-foreground ml-1">{unit}</span>}
      </div>
    </div>
  );
}

function getBetaInterpretation(beta?: number | null) {
  if (!beta) return null;
  if (beta < 0.95) return { label: "Infant Mortality", color: "text-blue-400", desc: "Decreasing failure rate — burn-in phase" };
  if (beta <= 1.05) return { label: "Random / Exponential", color: "text-cyan-400", desc: "Constant failure rate — memoryless" };
  if (beta < 3) return { label: "Early Wear-Out", color: "text-yellow-400", desc: "Increasing failure rate — wear-out beginning" };
  return { label: "Wear-Out", color: "text-orange-400", desc: "Strongly increasing failure rate — aging" };
}

export default function LifeDataDetail() {
  const [, params] = useRoute("/life-data/:id");
  const id = Number(params?.id);
  const { data: analysis, isLoading } = useGetLifeDataAnalysis(id, { query: { enabled: !!id } });
  const { updateAnalysis, computeAnalysis, isUpdating, isComputing } = useLifeDataMutations();

  const [activeTab, setActiveTab] = useState("Data Sheet");
  const [points, setPoints] = useState<{ id?: number; time: number; suspended: boolean; quantity: number }[]>([]);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (analysis?.dataPoints) setPoints(analysis.dataPoints);
  }, [analysis]);

  const handleAddPoint = () => setPoints([...points, { time: 0, suspended: false, quantity: 1 }]);
  const handleRemovePoint = (i: number) => setPoints(points.filter((_, idx) => idx !== i));
  const handleUpdatePoint = (i: number, field: string, value: any) => {
    const next = [...points];
    next[i] = { ...next[i], [field]: value };
    setPoints(next);
  };

  const handleSave = async () => {
    if (!analysis) return;
    await updateAnalysis({ id, data: { dataPoints: points as any } });
  };

  const handleCompute = async () => {
    await handleSave();
    const res = await computeAnalysis({ id });
    setResults(res);
    setActiveTab("Reliability R(t)");
  };

  if (isLoading || !analysis) {
    return <Layout><div className="p-8 font-mono text-muted-foreground">Loading analysis...</div></Layout>;
  }

  const r = results;
  const beta = r?.beta ?? analysis.beta;
  const eta = r?.eta ?? analysis.eta;
  const mu = r?.mu ?? analysis.mu;
  const sigma = r?.sigma ?? analysis.sigma;
  const lambda = r?.lambda ?? analysis.lambda;
  const mttf = r?.mttf ?? analysis.mttf;
  const b10 = r?.b10Life ?? analysis.b10Life;
  const b50 = r?.b50Life ?? analysis.b50Life;
  const interp = getBetaInterpretation(beta);

  const bLives = r ? [
    { label: "B1", value: r.b1Life, pct: 1 },
    { label: "B5", value: r.b5Life, pct: 5 },
    { label: "B10", value: r.b10Life, pct: 10 },
    { label: "B20", value: r.b20Life, pct: 20 },
    { label: "B50 (Median)", value: r.b50Life, pct: 50 },
    { label: "B90", value: r.b90Life, pct: 90 },
    { label: "MTTF (Mean)", value: r.mttf, pct: null },
  ] : [];

  return (
    <Layout>
      <div className="flex flex-col h-full space-y-4 animate-in fade-in duration-300 pb-16">
        {/* Header */}
        <div className="flex items-center gap-4 shrink-0">
          <Link href="/life-data" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{analysis.name}</h1>
            <p className="text-muted-foreground font-mono text-sm capitalize">
              {analysis.distributionType} Distribution • {analysis.estimationMethod?.toUpperCase()} Estimation
            </p>
          </div>
          <div className="ml-auto flex gap-3">
            <Button variant="outline" onClick={handleSave} disabled={isUpdating} className="border-border/50">
              <Save className="w-4 h-4 mr-2" /> {isUpdating ? "Saving..." : "Save Data"}
            </Button>
            <Button onClick={handleCompute} disabled={isComputing} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Calculator className="w-4 h-4 mr-2" /> {isComputing ? "Computing..." : "Compute"}
            </Button>
          </div>
        </div>

        {/* Parameter summary bar */}
        {(mttf || beta) && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 shrink-0">
            {analysis.distributionType === "weibull" && (
              <>
                <ParamBox label="β (Shape)" value={beta} />
                <ParamBox label="η (Scale)" value={eta} unit="h" />
              </>
            )}
            {(analysis.distributionType === "normal" || analysis.distributionType === "lognormal") && (
              <>
                <ParamBox label="μ (Log-Mean)" value={mu} />
                <ParamBox label="σ (Log-Std)" value={sigma} />
              </>
            )}
            {analysis.distributionType === "exponential" && (
              <ParamBox label="λ (Failure Rate)" value={lambda} unit="1/h" />
            )}
            <ParamBox label="MTTF" value={mttf} unit="h" />
            {b10 && <ParamBox label="B10 Life" value={b10} unit="h" />}
            {b50 && <ParamBox label="B50 Life" value={b50} unit="h" />}
            {interp && (
              <div className="bg-secondary/20 rounded-lg p-3 border border-border/30 col-span-2">
                <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider mb-1">Hazard Class</div>
                <div className={cn("font-semibold text-sm", interp.color)}>{interp.label}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{interp.desc}</div>
              </div>
            )}
          </div>
        )}

        {/* Tab bar */}
        <div className="flex gap-1 border-b border-border/40 shrink-0">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors border-b-2 -mb-px",
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 min-h-0">

          {/* DATA SHEET */}
          {activeTab === "Data Sheet" && (
            <Card className="border-border/50 shadow-md flex flex-col h-[500px]">
              <div className="p-4 border-b border-border/50 flex justify-between items-center bg-secondary/20">
                <span className="font-semibold text-sm">Life Data Points — {points.length} rows</span>
                <Button variant="ghost" size="sm" onClick={handleAddPoint} className="h-8 px-3 text-xs">
                  <Plus className="w-3 h-3 mr-1" /> Add Row
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <table className="w-full text-sm font-mono">
                  <thead className="bg-secondary/20 sticky top-0 backdrop-blur-sm">
                    <tr>
                      <th className="p-3 text-left text-xs text-muted-foreground font-medium">#</th>
                      <th className="p-3 text-left text-xs text-muted-foreground font-medium">Time to Failure (h)</th>
                      <th className="p-3 text-center text-xs text-muted-foreground font-medium">Suspended (S)</th>
                      <th className="p-3 text-left text-xs text-muted-foreground font-medium">Qty</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((pt, i) => (
                      <tr key={i} className="border-b border-border/20 hover:bg-secondary/10">
                        <td className="p-2 text-muted-foreground text-xs w-8">{i + 1}</td>
                        <td className="p-2">
                          <Input type="number" value={pt.time || ""} onChange={e => handleUpdatePoint(i, "time", parseFloat(e.target.value))} className="h-8 bg-transparent border-border/50 font-mono w-36" />
                        </td>
                        <td className="p-2 text-center">
                          <Checkbox checked={pt.suspended} onCheckedChange={c => handleUpdatePoint(i, "suspended", !!c)} />
                        </td>
                        <td className="p-2">
                          <Input type="number" value={pt.quantity || ""} onChange={e => handleUpdatePoint(i, "quantity", parseInt(e.target.value))} className="h-8 w-16 bg-transparent border-border/50 font-mono" />
                        </td>
                        <td className="p-2">
                          <button onClick={() => handleRemovePoint(i)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors">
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

          {/* RELIABILITY R(t) */}
          {activeTab === "Reliability R(t)" && (
            <Card className="p-6 border-border/50 shadow-md h-[520px] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-sm">System Reliability vs Time</h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">R(t) = probability of survival to time t</p>
                </div>
                {mttf && (
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground font-mono">MTTF</div>
                    <div className="font-mono font-bold text-primary">{mttf.toFixed(1)} h</div>
                  </div>
                )}
              </div>
              <div className="flex-1">
                {!r?.reliabilityCurve ? (
                  <EmptyChart label="Click Compute to generate the reliability curve" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={r.reliabilityCurve} margin={{ top: 5, right: 20, bottom: 20, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="time" stroke="hsl(var(--border))" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <YAxis domain={[0, 1]} stroke="hsl(var(--border))" tick={AXIS_STYLE} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`${(v * 100).toFixed(2)}%`, "R(t)"]} labelFormatter={v => `t = ${v} h`} />
                      {mttf && <ReferenceLine x={mttf} stroke="hsl(var(--primary))" strokeDasharray="4 4" label={{ value: "MTTF", fill: "hsl(var(--primary))", fontSize: 10 }} />}
                      {b10 && <ReferenceLine x={b10} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "B10", fill: "#f59e0b", fontSize: 10 }} />}
                      <Line type="monotone" dataKey="reliability" stroke="#06b6d4" strokeWidth={3} dot={false} activeDot={{ r: 5, fill: "#06b6d4" }} name="R(t)" />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* FAILURE RATE h(t) */}
          {activeTab === "Failure Rate h(t)" && (
            <Card className="p-6 border-border/50 shadow-md h-[520px] flex flex-col">
              <div className="mb-4">
                <h3 className="font-semibold text-sm">Hazard Function h(t)</h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">Instantaneous failure rate — the bathtub curve shape</p>
              </div>
              <div className="flex-1">
                {!r?.failureRateCurve ? (
                  <EmptyChart label="Click Compute to generate the hazard curve" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={r.failureRateCurve} margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="time" stroke="hsl(var(--border))" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <YAxis stroke="hsl(var(--border))" tick={AXIS_STYLE} tickFormatter={v => v.toExponential(1)} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [v.toExponential(3), "h(t)"]} labelFormatter={v => `t = ${v} h`} />
                      <Line type="monotone" dataKey="hazard" stroke="#f59e0b" strokeWidth={2.5} dot={false} name="h(t)" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* PDF f(t) */}
          {activeTab === "PDF f(t)" && (
            <Card className="p-6 border-border/50 shadow-md h-[520px] flex flex-col">
              <div className="mb-4">
                <h3 className="font-semibold text-sm">Probability Density Function f(t)</h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">Distribution of failure times — area under curve = 1</p>
              </div>
              <div className="flex-1">
                {!r?.pdfCurve ? (
                  <EmptyChart label="Click Compute to generate the PDF curve" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={r.pdfCurve} margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="time" stroke="hsl(var(--border))" tick={AXIS_STYLE} label={{ value: "Time (h)", position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                      <YAxis stroke="hsl(var(--border))" tick={AXIS_STYLE} />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [v.toExponential(4), "f(t)"]} labelFormatter={v => `t = ${v} h`} />
                      {mttf && <ReferenceLine x={mttf} stroke="hsl(var(--primary))" strokeDasharray="4 4" label={{ value: "MTTF", fill: "hsl(var(--primary))", fontSize: 10 }} />}
                      <Line type="monotone" dataKey="pdf" stroke="#22c55e" strokeWidth={2.5} dot={false} name="f(t)" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* PROBABILITY PLOT */}
          {activeTab === "Probability Plot" && (
            <Card className="p-6 border-border/50 shadow-md h-[520px] flex flex-col">
              <div className="mb-4">
                <h3 className="font-semibold text-sm">Probability Plot</h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">
                  Median rank vs time — points should lie on the fitted line
                </p>
              </div>
              <div className="flex-1">
                {!r?.probabilityPlotPoints ? (
                  <EmptyChart label="Click Compute to generate the probability plot" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="time"
                        type="number"
                        scale="log"
                        domain={["auto", "auto"]}
                        tick={AXIS_STYLE}
                        stroke="hsl(var(--border))"
                        label={{ value: "Time (h) — log scale", position: "insideBottom", offset: -10, fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                      />
                      <YAxis
                        dataKey="unreliability"
                        type="number"
                        domain={[0, 1]}
                        tick={AXIS_STYLE}
                        stroke="hsl(var(--border))"
                        tickFormatter={v => `${(v * 100).toFixed(0)}%`}
                        label={{ value: "Unreliability F(t)", angle: -90, position: "insideLeft", fill: "hsl(var(--muted-foreground))", fontSize: 11, dx: -5 }}
                      />
                      <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                      <Line
                        data={r.fittedLine}
                        type="monotone"
                        dataKey="unreliability"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={false}
                        name="Fitted line"
                      />
                      <Scatter
                        data={r.probabilityPlotPoints.map((p: any) => ({ time: p.time, unreliability: p.medianRank }))}
                        fill="#f59e0b"
                        name="Data points"
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* B-LIVES TABLE */}
          {activeTab === "B-Lives" && (
            <div className="space-y-4">
              {!r ? (
                <Card className="p-12 border-border/50 flex items-center justify-center">
                  <div className="text-center space-y-2">
                    <div className="text-muted-foreground font-mono text-sm">No results yet</div>
                    <div className="text-xs text-muted-foreground">Click Compute to calculate B-life percentiles</div>
                  </div>
                </Card>
              ) : (
                <Card className="border-border/50 shadow-md overflow-hidden">
                  <div className="p-5 border-b border-border/40 bg-secondary/10">
                    <h3 className="font-semibold text-sm">B-Life Percentile Table</h3>
                    <p className="text-xs text-muted-foreground font-mono mt-1">
                      Bₓ = time at which x% of population has failed (x-th percentile of F(t))
                    </p>
                  </div>
                  <table className="w-full text-sm font-mono">
                    <thead className="bg-secondary/20">
                      <tr>
                        <th className="p-4 text-left text-xs text-muted-foreground uppercase tracking-wider">Percentile</th>
                        <th className="p-4 text-left text-xs text-muted-foreground uppercase tracking-wider">B-Life</th>
                        <th className="p-4 text-left text-xs text-muted-foreground uppercase tracking-wider">Interpretation</th>
                        <th className="p-4 text-right text-xs text-muted-foreground uppercase tracking-wider">vs MTTF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {bLives.map(row => (
                        <tr key={row.label} className={cn("hover:bg-secondary/10", row.label === "B10" && "bg-primary/5")}>
                          <td className="p-4">
                            <span className={cn(
                              "px-2 py-0.5 rounded text-xs font-bold",
                              row.label === "B10" ? "bg-primary/20 text-primary" :
                              row.label === "MTTF (Mean)" ? "bg-cyan-500/20 text-cyan-400" : "bg-secondary/50 text-foreground"
                            )}>
                              {row.label}
                            </span>
                          </td>
                          <td className="p-4 font-bold text-foreground">
                            {row.value != null ? (row.value >= 10000 ? row.value.toExponential(3) : row.value.toFixed(1)) : "—"}
                            <span className="text-muted-foreground font-normal ml-1 text-xs">h</span>
                          </td>
                          <td className="p-4 text-muted-foreground text-xs">
                            {row.pct != null
                              ? `${row.pct}% of population fails by this time`
                              : "Expected time to failure (average)"}
                          </td>
                          <td className="p-4 text-right text-muted-foreground">
                            {row.value != null && r.mttf
                              ? `${((row.value / r.mttf) * 100).toFixed(1)}%`
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
