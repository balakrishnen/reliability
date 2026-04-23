import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FlaskConical, Info, Loader2, CheckCircle2 } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

type Mode = "time-terminated" | "binomial" | "sequential";

interface TimeRow { maxFailures: number; chiSquared: number; testTime: number; testTimeYears: number }
interface BinomialRow { allowedFailures: number; sampleSize: number }
interface SeqPoint { failures: number; acceptTime: number; rejectTime: number }
interface Result {
  mode: Mode;
  // time-terminated
  mtbfGoal?: number; confidence?: number; rows?: TimeRow[];
  // binomial
  reliabilityGoal?: number; // binomial rows uses same rows key
  // sequential
  mtbfReject?: number; discriminationRatio?: number; producerRisk?: number; consumerRisk?: number; A?: number; B?: number; boundaryPoints?: SeqPoint[]; expectedTestTimeAccept?: number; expectedTestTimeReject?: number;
}

const MODES: { id: Mode; label: string; sub: string }[] = [
  { id: "time-terminated", label: "Time-Terminated", sub: "Demonstrate MTBF using χ² method" },
  { id: "binomial", label: "Binomial (Success/Failure)", sub: "Reliability & sample size for one-shot or go/no-go tests" },
  { id: "sequential", label: "Sequential (SPRT)", sub: "Minimize expected test time with accept/reject boundaries" },
];

export default function ReliabilityDemoPage() {
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>("time-terminated");
  const [mtbfGoal, setMtbfGoal] = useState("1000");
  const [confidence, setConfidence] = useState("90");
  const [reliabilityGoal, setReliabilityGoal] = useState("0.90");
  const [discriminationRatio, setDiscriminationRatio] = useState("2.0");
  const [producerRisk, setProducerRisk] = useState("10");
  const [consumerRisk, setConsumerRisk] = useState("10");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  const compute = async () => {
    const C = parseFloat(confidence) / 100;
    const body: Record<string, any> = { mode, confidence: C };
    if (mode === "time-terminated") body.mtbfGoal = parseFloat(mtbfGoal);
    if (mode === "binomial") body.reliabilityGoal = parseFloat(reliabilityGoal);
    if (mode === "sequential") {
      body.mtbfGoal = parseFloat(mtbfGoal);
      body.discriminationRatio = parseFloat(discriminationRatio);
      body.producerRisk = parseFloat(producerRisk) / 100;
      body.consumerRisk = parseFloat(consumerRisk) / 100;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/reliability-demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      setResult(await res.json());
    } catch (e: any) {
      toast({ title: "Calculation error", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/reliability-demo" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="reliability-demo"
            toolLabel="Reliability Demo"
            getCurrentSnapshot={() => ({
              config: { mode, mtbfGoal, confidence, reliabilityGoal, discriminationRatio, producerRisk, consumerRisk },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as Partial<{ mode: Mode; mtbfGoal: string; confidence: string; reliabilityGoal: string; discriminationRatio: string; producerRisk: string; consumerRisk: string }>;
              if (c.mode) setMode(c.mode);
              if (c.mtbfGoal !== undefined) setMtbfGoal(c.mtbfGoal);
              if (c.confidence !== undefined) setConfidence(c.confidence);
              if (c.reliabilityGoal !== undefined) setReliabilityGoal(c.reliabilityGoal);
              if (c.discriminationRatio !== undefined) setDiscriminationRatio(c.discriminationRatio);
              if (c.producerRisk !== undefined) setProducerRisk(c.producerRisk);
              if (c.consumerRisk !== undefined) setConsumerRisk(c.consumerRisk);
              setResult((art.results as unknown as Result | null) ?? null);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <FlaskConical className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Reliability Demonstration</h1>
            <Badge variant="outline" className="font-mono text-xs">Test Planning</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Plan test time and sample size to statistically prove your MTBF or reliability goal at a given confidence level
          </p>
        </div>

        <div className="rounded-lg border border-teal-200/60 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed space-y-1">
              <p><strong>Time-Terminated:</strong> "How long must we test N units to demonstrate our MTBF goal with 90% confidence?" Uses the chi-squared distribution. Washing machine: to prove 3,000-hour MTBF, test 10 units for 693 hours with 0 allowed failures.</p>
              <p><strong>Binomial:</strong> For go/no-go (pass/fail) reliability. "How many units must survive our test to claim 90% reliability at 90% confidence?" Used in qualification testing.</p>
              <p><strong>Sequential (SPRT):</strong> Minimizes test time by accepting/rejecting as data arrives — no need to decide sample size upfront.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold">Test Type</h3>
              {MODES.map(m => (
                <button key={m.id} onClick={() => { setMode(m.id); setResult(null); }}
                  className={cn("w-full text-left rounded-lg border p-3 transition-all", mode === m.id ? "border-primary/50 bg-primary/5" : "border-border/50 hover:bg-secondary/30")}>
                  <div className="flex items-center gap-2">
                    {mode === m.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                    <div>
                      <div className="text-xs font-semibold">{m.label}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{m.sub}</div>
                    </div>
                  </div>
                </button>
              ))}
            </Card>

            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold">Parameters</h3>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-mono uppercase text-muted-foreground">Confidence Level (%)</Label>
                <Input type="number" value={confidence} onChange={e => setConfidence(e.target.value)} className="h-8 font-mono" min={50} max={99} />
              </div>
              {(mode === "time-terminated" || mode === "sequential") && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-mono uppercase text-muted-foreground">MTBF Goal (hours)</Label>
                  <Input type="number" value={mtbfGoal} onChange={e => setMtbfGoal(e.target.value)} className="h-8 font-mono" />
                </div>
              )}
              {mode === "binomial" && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-mono uppercase text-muted-foreground">Reliability Goal (0–1)</Label>
                  <Input type="number" value={reliabilityGoal} onChange={e => setReliabilityGoal(e.target.value)} className="h-8 font-mono" step="0.01" min="0.5" max="0.9999" />
                </div>
              )}
              {mode === "sequential" && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-mono uppercase text-muted-foreground">Discrimination Ratio (d = θ₁/θ₀)</Label>
                    <Input type="number" value={discriminationRatio} onChange={e => setDiscriminationRatio(e.target.value)} className="h-8 font-mono" step="0.1" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-mono uppercase text-muted-foreground">Producer Risk α (%)</Label>
                      <Input type="number" value={producerRisk} onChange={e => setProducerRisk(e.target.value)} className="h-8 font-mono" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] font-mono uppercase text-muted-foreground">Consumer Risk β (%)</Label>
                      <Input type="number" value={consumerRisk} onChange={e => setConsumerRisk(e.target.value)} className="h-8 font-mono" />
                    </div>
                  </div>
                </>
              )}
              <Button onClick={compute} disabled={loading} className="w-full gap-1.5">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? "Computing..." : "Calculate Test Plan"}
              </Button>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {result?.mode === "time-terminated" && result.rows && (
              <Card className="p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold">Time-Terminated Test Plan</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Demonstrate MTBF ≥ <strong>{result.mtbfGoal?.toLocaleString()}h</strong> at <strong>{((result.confidence ?? 0) * 100).toFixed(0)}%</strong> confidence.
                    Choose how many failures you allow — more failures allowed = more test time required.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/50">
                        {["Max Failures (r)", "χ² Value", "Test Time (hours)", "Test Time (years)", ""].map(h => (
                          <th key={h} className="text-left py-2 px-3 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.map((row, i) => (
                        <tr key={i} className={cn("border-b border-border/20", i === 0 && "bg-emerald-50/50 dark:bg-emerald-950/20")}>
                          <td className="py-2 px-3 font-mono font-bold">{row.maxFailures}</td>
                          <td className="py-2 px-3 font-mono">{row.chiSquared.toFixed(3)}</td>
                          <td className="py-2 px-3 font-mono font-semibold">{row.testTime.toLocaleString(undefined, { maximumFractionDigits: 0 })} hr</td>
                          <td className="py-2 px-3 font-mono">{row.testTimeYears.toFixed(2)} yr</td>
                          <td className="py-2 px-3">{i === 0 && <Badge variant="outline" className="text-[9px] text-emerald-600 border-emerald-300">Shortest test</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-secondary/30 rounded-lg p-3 text-[11px] text-muted-foreground">
                  <strong>Washing machine example:</strong> To demonstrate 3,000-hour MTBF at 90% confidence with 0 failures allowed,
                  test for {result.rows[0] ? `${(result.rows[0].testTime * (1000 / (result.mtbfGoal ?? 1000))).toFixed(0)} hours per unit` : "—"}.
                  You can split this across multiple units: 10 units × {result.rows[0] ? `${(result.rows[0].testTime * (1000 / (result.mtbfGoal ?? 1000)) / 10).toFixed(0)} hours` : "—"} each.
                </div>
              </Card>
            )}

            {result?.mode === "binomial" && result.rows && (
              <Card className="p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold">Binomial Sample Size Plan</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Demonstrate reliability ≥ <strong>{((result.reliabilityGoal ?? 0) * 100).toFixed(0)}%</strong> at <strong>{((result.confidence ?? 0) * 100).toFixed(0)}%</strong> confidence.
                    All units must survive the test duration (or up to r failures allowed).
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/50">
                        {["Failures Allowed (r)", "Sample Size (n)", ""].map(h => (
                          <th key={h} className="text-left py-2 px-3 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(result.rows as unknown as BinomialRow[]).map((row, i) => (
                        <tr key={i} className={cn("border-b border-border/20", i === 0 && "bg-emerald-50/50 dark:bg-emerald-950/20")}>
                          <td className="py-2 px-3 font-mono font-bold">{row.allowedFailures}</td>
                          <td className="py-2 px-3 font-mono font-semibold">{row.sampleSize} units</td>
                          <td className="py-2 px-3">{i === 0 && <Badge variant="outline" className="text-[9px] text-emerald-600 border-emerald-300">Most common (zero-failure)</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-secondary/30 rounded-lg p-3 text-[11px] text-muted-foreground">
                  <strong>Interpretation:</strong> With <strong>{(result.rows as unknown as BinomialRow[])[0]?.sampleSize} units</strong> all surviving the specified test duration,
                  you can claim {((result.reliabilityGoal ?? 0) * 100).toFixed(0)}% reliability at {((result.confidence ?? 0) * 100).toFixed(0)}% confidence.
                  For a washing machine, define "success" as completing the target number of wash cycles without failure.
                </div>
              </Card>
            )}

            {result?.mode === "sequential" && result.boundaryPoints && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Card className="p-4 space-y-1 text-center">
                    <div className="text-[10px] font-mono uppercase text-muted-foreground">Expected Test Time (Accept)</div>
                    <div className="text-2xl font-bold font-mono text-emerald-600">{result.expectedTestTimeAccept?.toFixed(0)} hr</div>
                    <div className="text-[10px] text-muted-foreground">E[T | H₀ true]</div>
                  </Card>
                  <Card className="p-4 space-y-1 text-center">
                    <div className="text-[10px] font-mono uppercase text-muted-foreground">Expected Test Time (Reject)</div>
                    <div className="text-2xl font-bold font-mono text-red-600">{result.expectedTestTimeReject?.toFixed(0)} hr</div>
                    <div className="text-[10px] text-muted-foreground">E[T | H₁ true]</div>
                  </Card>
                </div>

                <Card className="p-5 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold">SPRT Accept / Reject Boundaries</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      H₀: MTBF ≥ {result.mtbfGoal?.toLocaleString()}h  ·  H₁: MTBF ≤ {result.mtbfReject?.toFixed(0)}h  ·  α={((result.producerRisk ?? 0) * 100).toFixed(0)}%  ·  β={((result.consumerRisk ?? 0) * 100).toFixed(0)}%
                    </p>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={result.boundaryPoints} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.4)" />
                        <XAxis dataKey="failures" tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "Cumulative Failures", position: "insideBottomRight", offset: -5, fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "Cumulative Test Time (hr)", angle: -90, position: "insideLeft", fontSize: 10 }} />
                        <Tooltip contentStyle={{ fontSize: 11 }} formatter={(v: any, name: string) => [`${Number(v).toFixed(0)} hr`, name]} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Line type="linear" dataKey="acceptTime" stroke="hsl(142 72% 45%)" strokeWidth={2} dot={false} name="Accept boundary" strokeDasharray="6 3" />
                        <Line type="linear" dataKey="rejectTime" stroke="hsl(0 84% 60%)" strokeWidth={2} dot={false} name="Reject boundary" strokeDasharray="6 3" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="text-[10px] text-muted-foreground bg-secondary/30 rounded-lg p-3">
                    Plot cumulative test time vs cumulative failures in real time. If your data crosses the <span className="text-emerald-600 font-semibold">green line</span> (accept), stop — MTBF goal demonstrated.
                    If it crosses the <span className="text-red-500 font-semibold">red line</span> (reject), stop — MTBF goal not met. Between lines = continue testing.
                  </div>
                </Card>
              </>
            )}

            {!result && (
              <div className="flex items-center justify-center h-64 rounded-lg border border-dashed border-border/50 text-center">
                <div className="text-muted-foreground space-y-2">
                  <FlaskConical className="w-10 h-10 mx-auto opacity-20" />
                  <p className="text-sm">Select a test type and click <strong>Calculate Test Plan</strong></p>
                  <p className="text-xs opacity-70">Supports time-terminated (χ²), binomial success/failure, and sequential (SPRT) methods</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
