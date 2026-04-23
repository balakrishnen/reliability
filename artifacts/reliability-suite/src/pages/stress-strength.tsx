import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Legend,
} from "recharts";
import { Sigma, Calculator, ShieldCheck, AlertTriangle, Info } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { cn } from "@/lib/utils";

interface SSResult {
  reliability: number;
  unreliability: number;
  safetyMargin: number;
  safetyFactor: number;
  coupleCoefficient: number;
  safetyIndex: number;
  zScore: number;
  distributionType: string;
  distributionPoints: Array<{ x: number; stressPdf: number; strengthPdf: number }>;
}

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "ui-monospace, monospace",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "ui-monospace, monospace", fill: "hsl(var(--muted-foreground))" };

function fmt(v: number, d = 4) { return isFinite(v) ? v.toFixed(d) : "—"; }

// Custom tooltip for the distribution overlap chart
function DistTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={TOOLTIP_STYLE} className="p-2 border shadow-md">
      <p className="font-mono text-xs text-muted-foreground mb-1">x = {Number(label).toFixed(2)}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="font-mono text-xs" style={{ color: p.color }}>
          {p.name === "stressPdf" ? "Stress" : "Strength"}: {Number(p.value).toExponential(3)}
        </p>
      ))}
    </div>
  );
}

export default function StressStrength() {
  const { toast } = useToast();
  const [distType, setDistType] = useState<"normal" | "lognormal">("normal");
  const [inputs, setInputs] = useState({
    stressMean: "500",
    stressStd: "50",
    strengthMean: "700",
    strengthStd: "60",
  });
  const [result, setResult] = useState<SSResult | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setInputs(p => ({ ...p, [k]: v }));

  const calculate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/calc/stress-strength", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stressMean: parseFloat(inputs.stressMean),
          stressStd: parseFloat(inputs.stressStd),
          strengthMean: parseFloat(inputs.strengthMean),
          strengthStd: parseFloat(inputs.strengthStd),
          distributionType: distType,
        }),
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

  // Compute overlap region x range for reference line
  const overlapX = result
    ? result.distributionPoints
        .filter(p => p.stressPdf > 1e-6 && p.strengthPdf > 1e-6)
    : [];
  const overlapStart = overlapX.length ? overlapX[0].x : null;
  const overlapEnd   = overlapX.length ? overlapX[overlapX.length - 1].x : null;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/stress-strength" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="stress-strength"
            toolLabel="Stress-Strength"
            getCurrentSnapshot={() => ({
              config: { distType, inputs },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { distType?: typeof distType; inputs?: typeof inputs };
              if (c.distType) setDistType(c.distType);
              if (c.inputs) setInputs(c.inputs);
              setResult((art.results as unknown as SSResult | null) ?? null);
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Sigma className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Stress-Strength Analysis</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §V.A</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">
              Statistical interference theory — R = P(Strength &gt; Stress)
            </p>
          </div>
          <Button onClick={calculate} disabled={loading} size="lg">
            <Calculator className="w-4 h-4 mr-2" />
            {loading ? "Calculating…" : "Calculate Reliability"}
          </Button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* ── Inputs ────────────────────────────────────────────────── */}
          <div className="space-y-4">
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4">Distribution Type</h2>
              <div className="grid grid-cols-2 gap-2">
                {(["normal", "lognormal"] as const).map(d => (
                  <button key={d} onClick={() => { setDistType(d); setResult(null); }}
                    className={cn(
                      "p-3 rounded-lg border text-sm font-semibold transition-all capitalize",
                      distType === d
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border/50 text-muted-foreground hover:border-border",
                    )}>
                    {d === "normal" ? "Normal (Gaussian)" : "Lognormal"}
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-5 border-border/50">
              <div className="space-y-5">
                <div>
                  <h2 className="font-semibold mb-3 text-amber-600 dark:text-amber-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Stress Distribution
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Mean (μ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.stressMean}
                        onChange={e => set("stressMean", e.target.value)} placeholder="500" />
                    </div>
                    <div>
                      <Label>Std Dev (σ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.stressStd}
                        onChange={e => set("stressStd", e.target.value)} placeholder="50" />
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/40 pt-4">
                  <h2 className="font-semibold mb-3 text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> Strength Distribution
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Mean (μ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.strengthMean}
                        onChange={e => set("strengthMean", e.target.value)} placeholder="700" />
                    </div>
                    <div>
                      <Label>Std Dev (σ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.strengthStd}
                        onChange={e => set("strengthStd", e.target.value)} placeholder="60" />
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Guidance card */}
            <Card className="p-4 border-border/50 bg-secondary/10">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground leading-relaxed space-y-1">
                  <p><strong className="text-foreground">Washing machine drum bearing example:</strong></p>
                  <p>Stress μ = 850 N (max drum radial load, σ = 120 N)</p>
                  <p>Strength μ = 1,400 N (bearing rated load, σ = 140 N)</p>
                  <p>Target: safety index β ≥ 3 → R ≥ 99.87%</p>
                </div>
              </div>
            </Card>
          </div>

          {/* ── Results ──────────────────────────────────────────────── */}
          <div className="space-y-4">
            {result ? (
              <>
                {/* Reliability result */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary" /> Reliability Result
                  </h2>
                  <div className="text-center p-6 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
                      R = P(Strength &gt; Stress)
                    </div>
                    <div className={cn(
                      "text-5xl font-bold font-mono mb-1",
                      result.reliability >= 0.9999 ? "text-emerald-500"
                        : result.reliability >= 0.99 ? "text-amber-500"
                        : "text-red-500",
                    )}>
                      {(result.reliability * 100).toFixed(4)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Probability of non-failure</div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Metric label="Unreliability (Pf)"   value={fmt(result.unreliability, 6)}
                      accent={result.unreliability < 0.01 ? "emerald" : "red"} sub="P(failure)" />
                    <Metric label="Safety Factor (SF)"   value={fmt(result.safetyFactor, 3)}
                      accent={result.safetyFactor >= 2 ? "emerald" : result.safetyFactor >= 1.2 ? "amber" : "red"} sub="μ_strength / μ_stress" />
                    <Metric label="Safety Margin (SM)"   value={fmt(result.safetyMargin, 2)}
                      accent="blue" sub="μ_strength − μ_stress" />
                    <Metric label="Safety Index (β)"     value={fmt(result.safetyIndex, 3)}
                      accent={result.safetyIndex >= 3 ? "emerald" : result.safetyIndex >= 1.5 ? "amber" : "red"} sub={`β ≥ 3 → R ≥ 99.87%`} />
                    <Metric label="Z-Score"              value={fmt(result.zScore, 4)}
                      accent="blue" sub="Standardised margin" />
                    <Metric label="Coupling Coefficient" value={fmt(result.coupleCoefficient, 4)}
                      accent={result.coupleCoefficient < 0.1 ? "emerald" : "amber"} sub="Interference measure" />
                  </div>
                </Card>

                {/* Distribution overlap chart */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-1">Distribution Overlap</h2>
                  <p className="text-xs text-muted-foreground font-mono mb-4">
                    Failure region = area where stress &gt; strength (shaded overlap)
                  </p>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={result.distributionPoints} margin={{ top: 4, right: 8, bottom: 24, left: 8 }}>
                      <defs>
                        <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="rgb(245,158,11)" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="rgb(245,158,11)" stopOpacity={0.05} />
                        </linearGradient>
                        <linearGradient id="strengthGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="rgb(16,185,129)" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="rgb(16,185,129)" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="x" tick={AXIS_STYLE}
                        label={{ value: "Value", position: "insideBottom", offset: -12, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace,monospace" }}
                        tickFormatter={(v: number) => v.toFixed(0)} />
                      <YAxis tick={AXIS_STYLE} tickFormatter={(v: number) => v.toExponential(0)}
                        label={{ value: "PDF", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace,monospace" }} />
                      <RechartsTooltip content={<DistTooltip />} />
                      {overlapStart !== null && overlapEnd !== null && (
                        <>
                          <ReferenceLine x={overlapStart} stroke="rgba(239,68,68,0.3)" strokeDasharray="4 2" />
                          <ReferenceLine x={overlapEnd}   stroke="rgba(239,68,68,0.3)" strokeDasharray="4 2" />
                        </>
                      )}
                      <Area type="monotone" dataKey="stressPdf"   name="stressPdf"
                        stroke="rgb(245,158,11)" fill="url(#stressGrad)"   strokeWidth={2} dot={false} />
                      <Area type="monotone" dataKey="strengthPdf" name="strengthPdf"
                        stroke="rgb(16,185,129)" fill="url(#strengthGrad)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div className="flex items-center justify-center gap-5 mt-1">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-3 h-0.5 bg-amber-500 rounded" /> Stress (load)
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-3 h-0.5 bg-emerald-500 rounded" /> Strength (capacity)
                    </div>
                    {overlapStart !== null && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <div className="w-3 h-0.5 bg-red-400 rounded border-dashed" style={{ borderTop: "2px dashed" }} /> Interference zone
                      </div>
                    )}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[480px]">
                <Sigma className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">
                  Enter stress and strength distribution parameters, then calculate to see reliability, safety factor, and the interference chart.
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function Metric({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  const col: Record<string, string> = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    blue: "text-blue-600 dark:text-blue-400",
    amber: "text-amber-600 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
  };
  return (
    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
      <div className="text-xs text-muted-foreground font-mono mb-1">{label}</div>
      <div className={cn("text-lg font-bold font-mono", col[accent] ?? "")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{sub}</div>
    </div>
  );
}
