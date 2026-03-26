import { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { useGetSnAnalysis, useSnMutations } from "@/hooks/use-sn-analysis";
import type { SnDataPoint, SnComputeResult } from "@/hooks/use-sn-analysis";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Line, ComposedChart, ReferenceLine,
} from "recharts";
import { Calculator, Save, Plus, Trash2, ArrowLeft, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = ["Data Sheet", "S-N Curve", "Parameters"];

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

function ParamBox({ label, value, unit, sub }: { label: string; value?: number | null; unit?: string; sub?: string }) {
  if (value == null) return null;
  return (
    <div className="bg-secondary/20 rounded-lg p-3 border border-border/30">
      <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider mb-1">{label}{sub && <sub className="ml-0.5">{sub}</sub>}</div>
      <div className="font-mono font-bold text-foreground text-lg">
        {value >= 1e6 ? value.toExponential(3) : value >= 100 ? value.toFixed(1) : value.toFixed(4)}
        {unit && <span className="text-xs text-muted-foreground ml-1">{unit}</span>}
      </div>
    </div>
  );
}

function CustomDot(props: any) {
  const { cx, cy, payload } = props;
  if (payload?.runout) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={5} fill="none" stroke="hsl(var(--primary))" strokeWidth={1.5} />
        <line x1={cx + 6} y1={cy} x2={cx + 11} y2={cy} stroke="hsl(var(--primary))" strokeWidth={1.5} />
        <polygon points={`${cx + 11},${cy - 4} ${cx + 16},${cy} ${cx + 11},${cy + 4}`} fill="hsl(var(--primary))" />
      </g>
    );
  }
  return <circle cx={cx} cy={cy} r={5} fill="hsl(var(--primary))" fillOpacity={0.85} />;
}

export default function SnAnalysisDetail() {
  const [, params] = useRoute("/sn-analysis/:id");
  const id = Number(params?.id);
  const { data: analysis, isLoading } = useGetSnAnalysis(id);
  const { updateAnalysis, computeAnalysis, isUpdating, isComputing } = useSnMutations();

  const [activeTab, setActiveTab] = useState("Data Sheet");
  const [points, setPoints] = useState<SnDataPoint[]>([]);
  const [results, setResults] = useState<SnComputeResult | null>(null);
  const [name, setName] = useState("");
  const [material, setMaterial] = useState("");

  useEffect(() => {
    if (analysis) {
      setPoints(analysis.dataPoints ?? []);
      setName(analysis.name);
      setMaterial(analysis.material ?? "");
      if (analysis.k != null) {
        setResults({
          k: analysis.k,
          nd: analysis.nd!,
          sd: analysis.sd!,
          ts: analysis.ts ?? undefined,
          tn: analysis.tn ?? undefined,
          method: analysis.method,
          wohlerCurve: [],
          engine: "cached",
        });
      }
    }
  }, [analysis]);

  const handleAddPoint = () => setPoints(prev => [...prev, { load: 0, cycles: 0, runout: false }]);
  const handleRemovePoint = (i: number) => setPoints(prev => prev.filter((_, idx) => idx !== i));
  const handleUpdatePoint = (i: number, field: keyof SnDataPoint, value: any) => {
    setPoints(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  };

  const handleSave = async () => {
    await updateAnalysis({ id, data: { name, material: material || undefined, dataPoints: points } });
  };

  const handleCompute = async () => {
    await handleSave();
    const res = await computeAnalysis(id);
    setResults(res as SnComputeResult);
    setActiveTab("S-N Curve");
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64 text-muted-foreground font-mono">Loading…</div>
      </Layout>
    );
  }
  if (!analysis) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64 text-muted-foreground font-mono">Analysis not found.</div>
      </Layout>
    );
  }

  const scatterData = points.map((p, i) => ({ ...p, index: i }));
  const wohlerData = results?.wohlerCurve ?? [];
  const hasCurve = wohlerData.length > 0;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <Link href="/sn-analysis" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2">
              <ArrowLeft className="w-4 h-4" /> S-N Analyses
            </Link>
            <div className="flex items-center gap-3 flex-wrap">
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                className="text-xl font-bold bg-transparent border-none p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 max-w-sm"
              />
              {material && (
                <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full bg-secondary/50 text-muted-foreground">
                  <FlaskConical className="w-3 h-3" /> {material}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleSave} disabled={isUpdating}>
              <Save className="w-4 h-4 mr-1.5" />
              {isUpdating ? "Saving…" : "Save"}
            </Button>
            <Button size="sm" onClick={handleCompute} disabled={isComputing || points.length < 4} className="bg-primary hover:bg-primary/90">
              <Calculator className="w-4 h-4 mr-1.5" />
              {isComputing ? "Computing…" : "Fit Curve"}
            </Button>
          </div>
        </div>

        <div className="flex border-b border-border/50 gap-0">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium font-mono transition-colors border-b-2 -mb-px",
                activeTab === tab
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "Data Sheet" && (
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-secondary/20">
                    <th className="text-left px-4 py-3 font-mono text-xs text-muted-foreground uppercase tracking-wider w-8">#</th>
                    <th className="text-left px-4 py-3 font-mono text-xs text-muted-foreground uppercase tracking-wider">Stress Amplitude (MPa)</th>
                    <th className="text-left px-4 py-3 font-mono text-xs text-muted-foreground uppercase tracking-wider">Cycles to Failure</th>
                    <th className="text-left px-4 py-3 font-mono text-xs text-muted-foreground uppercase tracking-wider">Run-out</th>
                    <th className="px-4 py-3 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {points.map((pt, i) => (
                    <tr key={i} className="border-b border-border/30 hover:bg-secondary/10 transition-colors group">
                      <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{i + 1}</td>
                      <td className="px-4 py-2">
                        <Input
                          type="number"
                          min={0}
                          value={pt.load}
                          onChange={e => handleUpdatePoint(i, "load", parseFloat(e.target.value) || 0)}
                          className="h-8 font-mono text-sm w-36"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          type="number"
                          min={0}
                          value={pt.cycles}
                          onChange={e => handleUpdatePoint(i, "cycles", parseFloat(e.target.value) || 0)}
                          className="h-8 font-mono text-sm w-36"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Checkbox
                          checked={pt.runout}
                          onCheckedChange={v => handleUpdatePoint(i, "runout", Boolean(v))}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                          onClick={() => handleRemovePoint(i)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {points.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground font-mono text-sm">
                        No data points. Add at least 4 to fit a curve.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-border/30">
              <Button variant="outline" size="sm" onClick={handleAddPoint}>
                <Plus className="w-4 h-4 mr-1.5" /> Add Point
              </Button>
            </div>
          </Card>
        )}

        {activeTab === "S-N Curve" && (
          <div className="space-y-4">
            {!hasCurve ? (
              <Card className="h-80 flex items-center justify-center">
                <div className="text-center text-muted-foreground font-mono text-sm space-y-2">
                  <p>No curve fitted yet.</p>
                  <p className="text-xs">Add at least 4 data points and click "Fit Curve".</p>
                </div>
              </Card>
            ) : (
              <Card className="p-4">
                <div className="text-xs font-mono text-muted-foreground mb-3 uppercase tracking-wider">Wöhler S-N Diagram (log-log)</div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis
                        dataKey="cycles"
                        type="number"
                        scale="log"
                        domain={["auto", "auto"]}
                        tickFormatter={v => v >= 1e6 ? `${(v / 1e6).toFixed(0)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : `${v}`}
                        tick={AXIS_STYLE}
                        label={{ value: "Cycles N", position: "insideBottom", offset: -4, style: AXIS_STYLE }}
                      />
                      <YAxis
                        dataKey="stress"
                        type="number"
                        scale="log"
                        domain={["auto", "auto"]}
                        tickFormatter={v => `${v}`}
                        tick={AXIS_STYLE}
                        label={{ value: "Stress σ_a (MPa)", angle: -90, position: "insideLeft", style: AXIS_STYLE }}
                      />
                      <RechartsTooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val: any, name: string) => [
                          typeof val === "number" ? val.toFixed(2) : val,
                          name === "stress" ? "σ_a (MPa)" : "Cycles N",
                        ]}
                      />
                      <Line
                        data={wohlerData}
                        type="monotone"
                        dataKey="stress"
                        stroke="hsl(207, 90%, 40%)"
                        strokeWidth={2}
                        dot={false}
                        name="Fitted Curve"
                      />
                      <Scatter
                        data={scatterData.filter(p => !p.runout).map(p => ({ cycles: p.cycles, stress: p.load }))}
                        fill="hsl(207, 90%, 40%)"
                        opacity={0.85}
                        name="Failure"
                        shape={<CustomDot />}
                      />
                      <Scatter
                        data={scatterData.filter(p => p.runout).map(p => ({ cycles: p.cycles, stress: p.load }))}
                        fill="hsl(var(--muted-foreground))"
                        opacity={0.6}
                        name="Run-out"
                        shape={<CustomDot />}
                      />
                      {results?.nd && (
                        <ReferenceLine
                          x={results.nd}
                          stroke="hsl(var(--muted-foreground))"
                          strokeDasharray="6 3"
                          label={{ value: "N_D", style: { ...AXIS_STYLE, fontSize: 10 } }}
                        />
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex gap-4 text-xs font-mono text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-primary inline-block" /> Wöhler curve
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block opacity-85" /> Failure
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full border border-primary inline-block" /> Run-out →
                  </span>
                </div>
              </Card>
            )}
          </div>
        )}

        {activeTab === "Parameters" && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Fitted Parameters</div>
              {results == null ? (
                <div className="text-muted-foreground font-mono text-sm text-center py-8">
                  No parameters yet. Click "Fit Curve" to compute.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <ParamBox label="Slope k" value={results.k} />
                  <ParamBox label="N_D" value={results.nd} unit="cycles" />
                  <ParamBox label="S_D" value={results.sd} unit="MPa" />
                  <ParamBox label="T_s (scatter ratio)" value={results.ts ?? analysis.ts} />
                  <ParamBox label="T_n (scatter ratio)" value={results.tn ?? analysis.tn} />
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">S-N Equation</div>
              {results?.k && results.nd && results.sd ? (
                <div className="font-mono text-sm space-y-2 text-foreground">
                  <div className="bg-secondary/20 rounded-lg p-4 border border-border/30 text-base">
                    N · (S / {results.sd.toFixed(1)})^{results.k.toFixed(3)} = {results.nd.toExponential(2)}
                  </div>
                  <p className="text-xs text-muted-foreground pt-2">
                    where N = cycles to failure, S = stress amplitude (MPa),
                    k = Basquin slope, N_D = endurance limit cycles, S_D = endurance stress amplitude.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Method: <span className="text-foreground">{results.engine === "pylife/scipy" ? "pylife MaxLikeFull (MLE)" : results.method ?? "MaxLikeFull"}</span>
                  </p>
                </div>
              ) : (
                <div className="text-muted-foreground font-mono text-sm text-center py-8">
                  Fit the curve first to see the equation.
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">Material Properties</div>
              <div className="space-y-3 max-w-sm">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Material</label>
                  <Input
                    value={material}
                    onChange={e => setMaterial(e.target.value)}
                    placeholder="e.g. SAE 4340, Al 2024-T3"
                  />
                </div>
                <Button variant="outline" size="sm" onClick={handleSave} disabled={isUpdating}>
                  <Save className="w-4 h-4 mr-1.5" />
                  {isUpdating ? "Saving…" : "Save"}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
