import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Sigma, Calculator, ShieldCheck, AlertTriangle } from "lucide-react";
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

function fmt(v: number, d = 4) { return v.toFixed(d); }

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

  const maxPdf = result
    ? Math.max(...result.distributionPoints.map(p => Math.max(p.stressPdf, p.strengthPdf)))
    : 1;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/stress-strength" />
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Sigma className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Stress-Strength Analysis</h1>
            <Badge variant="outline" className="font-mono text-xs">CRE §V.A</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">Statistical interference theory — compute R = P(Strength &gt; Stress)</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4">Distribution Type</h2>
              <div className="grid grid-cols-2 gap-2">
                {(["normal", "lognormal"] as const).map(d => (
                  <button key={d} onClick={() => setDistType(d)}
                    className={cn("p-3 rounded-lg border text-sm font-semibold transition-all capitalize", distType === d ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border")}>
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
                      <Input className="mt-1.5 font-mono" value={inputs.stressMean} onChange={e => set("stressMean", e.target.value)} placeholder="500" />
                    </div>
                    <div>
                      <Label>Std Dev (σ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.stressStd} onChange={e => set("stressStd", e.target.value)} placeholder="50" />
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
                      <Input className="mt-1.5 font-mono" value={inputs.strengthMean} onChange={e => set("strengthMean", e.target.value)} placeholder="700" />
                    </div>
                    <div>
                      <Label>Std Dev (σ)</Label>
                      <Input className="mt-1.5 font-mono" value={inputs.strengthStd} onChange={e => set("strengthStd", e.target.value)} placeholder="60" />
                    </div>
                  </div>
                </div>
                <Button className="w-full" onClick={calculate} disabled={loading}>
                  <Calculator className="w-4 h-4 mr-2" />
                  {loading ? "Calculating…" : "Calculate Reliability"}
                </Button>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {result ? (
              <>
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Reliability Result</h2>
                  <div className="text-center p-6 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">R = P(Strength &gt; Stress)</div>
                    <div className={cn("text-5xl font-bold font-mono mb-1", result.reliability >= 0.99 ? "text-emerald-500" : result.reliability >= 0.9 ? "text-amber-500" : "text-red-500")}>
                      {(result.reliability * 100).toFixed(4)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Probability of non-failure</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Unreliability (Pf)</div>
                      <div className="text-lg font-bold font-mono text-red-500">{fmt(result.unreliability, 6)}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Safety Factor (SF)</div>
                      <div className={cn("text-lg font-bold font-mono", result.safetyFactor >= 2 ? "text-emerald-500" : result.safetyFactor >= 1.2 ? "text-amber-500" : "text-red-500")}>{fmt(result.safetyFactor, 3)}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Safety Margin (SM)</div>
                      <div className="text-lg font-bold font-mono">{fmt(result.safetyMargin, 2)}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Safety Index (β)</div>
                      <div className={cn("text-lg font-bold font-mono", result.safetyIndex >= 3 ? "text-emerald-500" : result.safetyIndex >= 1.5 ? "text-amber-500" : "text-red-500")}>{fmt(result.safetyIndex, 3)}</div>
                    </div>
                  </div>
                </Card>

                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4">Distribution Overlap</h2>
                  <div className="relative h-48 bg-secondary/20 rounded-xl overflow-hidden border border-border/30">
                    <svg className="w-full h-full" viewBox="0 0 600 192" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="rgb(245, 158, 11)" stopOpacity="0.5" />
                          <stop offset="100%" stopColor="rgb(245, 158, 11)" stopOpacity="0.05" />
                        </linearGradient>
                        <linearGradient id="strengthGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="rgb(16, 185, 129)" stopOpacity="0.5" />
                          <stop offset="100%" stopColor="rgb(16, 185, 129)" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      {result.distributionPoints.length > 1 && (() => {
                        const pts = result.distributionPoints;
                        const xMin = pts[0].x; const xMax = pts[pts.length - 1].x;
                        const xRange = xMax - xMin || 1;
                        const toSvgX = (x: number) => ((x - xMin) / xRange) * 600;
                        const toSvgY = (pdf: number) => 186 - (pdf / maxPdf) * 160;
                        const stressPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${toSvgX(p.x).toFixed(1)},${toSvgY(p.stressPdf).toFixed(1)}`).join(" ") + ` L${toSvgX(pts[pts.length-1].x)},186 L${toSvgX(pts[0].x)},186 Z`;
                        const strengthPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${toSvgX(p.x).toFixed(1)},${toSvgY(p.strengthPdf).toFixed(1)}`).join(" ") + ` L${toSvgX(pts[pts.length-1].x)},186 L${toSvgX(pts[0].x)},186 Z`;
                        return (<>
                          <path d={stressPath} fill="url(#stressGrad)" stroke="rgb(245,158,11)" strokeWidth="2" />
                          <path d={strengthPath} fill="url(#strengthGrad)" stroke="rgb(16,185,129)" strokeWidth="2" />
                        </>);
                      })()}
                    </svg>
                    <div className="absolute bottom-2 left-2 flex gap-4">
                      <div className="flex items-center gap-1.5 text-xs"><div className="w-3 h-0.5 bg-amber-500" />Stress</div>
                      <div className="flex items-center gap-1.5 text-xs"><div className="w-3 h-0.5 bg-emerald-500" />Strength</div>
                    </div>
                  </div>
                  <div className="mt-3 p-3 rounded-lg bg-secondary/20 border border-border/40">
                    <p className="text-xs text-muted-foreground font-mono">Z-score: <span className="text-foreground font-bold">{fmt(result.zScore, 4)}</span>  |  Coupling Coefficient: <span className="text-foreground font-bold">{fmt(result.coupleCoefficient, 4)}</span></p>
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[400px]">
                <Sigma className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">Enter stress and strength distribution parameters, then calculate to see reliability, safety factor, and the interference chart.</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
