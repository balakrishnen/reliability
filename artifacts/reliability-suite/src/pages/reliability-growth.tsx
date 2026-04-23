import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Plus, Trash2, Info, Loader2 } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Scatter, ScatterChart, CartesianGrid, Legend } from "recharts";

interface Result {
  beta: number;
  lambda: number;
  mtbfInstantaneous: number;
  mtbfCumulative: number;
  growthOccurring: boolean;
  interpretation: string;
  fittedPoints: Array<{ t: number; expectedFailures: number; mtbfInstantaneous: number }>;
  observedData: Array<{ t: number; failures: number }>;
  timeToGoal: number | null;
  testTime: number;
  failureCount: number;
}

function StatCard({ label, value, unit, sub, good }: { label: string; value: string; unit?: string; sub?: string; good?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-4 space-y-1", good === undefined ? "bg-secondary/20" : good ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50" : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50")}>
      <div className="text-[10px] font-mono uppercase text-muted-foreground">{label}</div>
      <div className={cn("text-2xl font-bold font-mono", good === undefined ? "" : good ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
        {value}{unit && <span className="text-sm ml-1 font-normal">{unit}</span>}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

export default function ReliabilityGrowthPage() {
  const { toast } = useToast();
  const [totalTestTime, setTotalTestTime] = useState("2000");
  const [mtbfGoal, setMtbfGoal] = useState("500");
  const [failureTimes, setFailureTimes] = useState<string[]>(["120", "380", "650", "920", "1350", "1700"]);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  const addTime = () => setFailureTimes(f => [...f, ""]);
  const removeTime = (i: number) => setFailureTimes(f => f.filter((_, idx) => idx !== i));
  const updateTime = (i: number, v: string) => setFailureTimes(f => f.map((x, idx) => idx === i ? v : x));

  const compute = async () => {
    const times = failureTimes.map(t => parseFloat(t)).filter(t => !isNaN(t) && t > 0);
    if (times.length < 2) { toast({ title: "Enter at least 2 failure times", variant: "destructive" }); return; }
    const T = parseFloat(totalTestTime);
    if (isNaN(T) || T <= 0) { toast({ title: "Enter a valid total test time", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/reliability-growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ failureTimes: times, totalTestTime: T, mtbfGoal: parseFloat(mtbfGoal) || undefined }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      setResult(await res.json());
    } catch (e: any) {
      toast({ title: "Calculation error", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  const combinedData = result ? result.fittedPoints.map(p => ({
    t: p.t,
    fitted: parseFloat(p.mtbfInstantaneous.toFixed(1)),
  })) : [];

  const goalLine = result?.mtbfGoal ? parseFloat(String(mtbfGoal)) : null;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/reliability-growth" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="reliability-growth"
            toolLabel="Reliability Growth"
            getCurrentSnapshot={() => ({
              config: { totalTestTime, mtbfGoal, failureTimes },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { totalTestTime?: string; mtbfGoal?: string; failureTimes?: string[] };
              if (c.totalTestTime !== undefined) setTotalTestTime(c.totalTestTime);
              if (c.mtbfGoal !== undefined) setMtbfGoal(c.mtbfGoal);
              if (c.failureTimes) setFailureTimes(c.failureTimes);
              setResult((art.results as unknown as Result | null) ?? null);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <TrendingUp className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Reliability Growth</h1>
            <Badge variant="outline" className="font-mono text-xs">Crow-AMSAA Model</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Track how MTBF improves across development test cycles — fit the AMSAA power law, forecast when you hit your target
          </p>
        </div>

        <div className="rounded-lg border border-teal-200/60 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed">
              <strong>Crow-AMSAA:</strong> Model: E[N(t)] = λ·t^β — where β&lt;1 means reliability is growing (each fix reduces the failure rate).
              Enter failure times from your development testing. After each failure, you fix the root cause and continue.
              <strong className="ml-1">Washing machine example:</strong> During 2000-hour development testing, log each time the drum, pump, or seals fail. β&lt;1 confirms your design fixes are working.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <Card className="p-4 space-y-4">
              <h3 className="text-sm font-bold">Test Configuration</h3>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground font-mono uppercase">Total Test Time (hours)</Label>
                <Input type="number" value={totalTestTime} onChange={e => setTotalTestTime(e.target.value)} className="h-8 text-sm font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground font-mono uppercase">MTBF Goal (hours)</Label>
                <Input type="number" value={mtbfGoal} onChange={e => setMtbfGoal(e.target.value)} placeholder="Optional" className="h-8 text-sm font-mono" />
              </div>
            </Card>

            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Failure Times (hours)</h3>
                <Button size="sm" variant="outline" onClick={addTime} className="h-7 text-xs gap-1">
                  <Plus className="w-3 h-3" /> Add
                </Button>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {failureTimes.map((t, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground font-mono w-5 text-right">{i + 1}.</span>
                    <Input type="number" value={t} onChange={e => updateTime(i, e.target.value)} className="h-7 text-xs font-mono" />
                    <button onClick={() => removeTime(i)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <Button onClick={compute} disabled={loading} className="w-full gap-1.5">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? "Computing..." : "Fit Crow-AMSAA Model"}
              </Button>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {result ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatCard label="β (growth)" value={result.beta.toFixed(3)} good={result.beta < 1} sub={result.beta < 1 ? "Growing ↑" : result.beta > 1 ? "Declining ↓" : "No growth"} />
                  <StatCard label="λ (scale)" value={result.lambda.toExponential(3)} />
                  <StatCard label="MTBF Instantaneous" value={result.mtbfInstantaneous.toFixed(0)} unit="hr" good={result.mtbfInstantaneous > parseFloat(mtbfGoal || "0")} />
                  <StatCard label="MTBF Cumulative" value={result.mtbfCumulative.toFixed(0)} unit="hr" />
                </div>

                <Card className="p-4 space-y-2">
                  <div className={cn("text-xs font-medium px-2 py-1 rounded", result.growthOccurring ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400")}>
                    {result.interpretation}
                  </div>
                  {result.timeToGoal && (
                    <div className="text-xs text-muted-foreground">
                      Projected time to reach <strong>{mtbfGoal}h</strong> MTBF goal: <span className="font-mono font-bold text-foreground">{result.timeToGoal.toFixed(0)} hours</span>
                      {result.timeToGoal > result.testTime && <span className="text-amber-600 ml-2">({((result.timeToGoal - result.testTime) / result.testTime * 100).toFixed(0)}% more test time needed)</span>}
                    </div>
                  )}
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-bold">MTBF Growth Curve</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={combinedData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.4)" />
                        <XAxis dataKey="t" tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "Test Time (hr)", position: "insideBottomRight", offset: -5, fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "MTBF (hr)", angle: -90, position: "insideLeft", fontSize: 10 }} />
                        <Tooltip formatter={(v: any) => [`${Number(v).toFixed(0)} hr`, "Instantaneous MTBF"]} labelFormatter={l => `t = ${l} hr`} contentStyle={{ fontSize: 11 }} />
                        <Line type="monotone" dataKey="fitted" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="MTBF Instantaneous" />
                        {goalLine && <ReferenceLine y={goalLine} stroke="hsl(142 72% 45%)" strokeDasharray="6 3" label={{ value: `Goal: ${goalLine}hr`, fill: "hsl(142 72% 45%)", fontSize: 10 }} />}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-bold">Cumulative Failures vs Test Time</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border)/0.4)" />
                        <XAxis dataKey="t" type="number" domain={[0, result.testTime]} tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "Time (hr)", position: "insideBottomRight", offset: -5, fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10, fontFamily: "monospace" }} label={{ value: "Cumul. Failures", angle: -90, position: "insideLeft", fontSize: 10 }} />
                        <Tooltip contentStyle={{ fontSize: 11 }} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Line data={result.fittedPoints} type="monotone" dataKey="expectedFailures" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Fitted" />
                        <Line data={result.observedData} type="monotone" dataKey="failures" stroke="hsl(25 95% 55%)" strokeWidth={0} dot={{ r: 4, fill: "hsl(25 95% 55%)" }} name="Observed" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </>
            ) : (
              <div className="flex items-center justify-center h-64 rounded-lg border border-dashed border-border/50 text-center">
                <div className="text-muted-foreground space-y-2">
                  <TrendingUp className="w-10 h-10 mx-auto opacity-20" />
                  <p className="text-sm">Enter failure times and click <strong>Fit Crow-AMSAA Model</strong></p>
                  <p className="text-xs opacity-70">Pre-loaded example: 6 failures over 2000-hour washing machine development test</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
