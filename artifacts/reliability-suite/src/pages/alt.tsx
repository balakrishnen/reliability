import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Legend,
} from "recharts";
import { Thermometer, Calculator, Info, FlaskConical, Zap } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "ui-monospace, monospace",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "ui-monospace, monospace", fill: "hsl(var(--muted-foreground))" };

interface AltResult {
  model: "arrhenius" | "ipl";
  accelerationFactor: number;
  lifeAtUse: number;
  mtbfAtUse: number | null;
  b10AtUse: number | null;
  reliability1000h: number | null;
  mtbfLower90: number | null;
  mtbfUpper90: number | null;
  xLabel: string;
  curvePoints: Array<{ x: number; af: number; life: number }>;
  testX: number;
  useX: number;
}

function fmt(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  if (v >= 1e6) return v.toExponential(2);
  return v.toFixed(digits);
}

function fmtYrs(hrs: number | null): string {
  if (hrs === null || !isFinite(hrs)) return "—";
  if (hrs >= 8760) return `${(hrs / 8760).toFixed(1)} yrs`;
  return `${hrs.toFixed(0)} hrs`;
}

const COMMON_EA = [
  { label: "Motor winding insulation (appliances)", ea: 1.0 },
  { label: "Semiconductor electromigration", ea: 0.5 },
  { label: "Corrosion / humidity-driven", ea: 0.7 },
  { label: "Gate oxide degradation", ea: 0.3 },
  { label: "Polymer / elastomer degradation", ea: 1.2 },
  { label: "Solder joint fatigue (thermal cycling)", ea: 0.12 },
  { label: "Ball bond failure", ea: 1.0 },
];

const IPL_PRESETS = [
  { label: "Vibration – fatigue (n ≈ 3–6)", n: 4 },
  { label: "Voltage – dielectric breakdown (n ≈ 7–12)", n: 9 },
  { label: "Current – electromigration (n ≈ 2–4)", n: 3 },
  { label: "Humidity – corrosion (n ≈ 1–3)", n: 2 },
];

export default function AltPage() {
  const { toast } = useToast();
  const [model, setModel] = useState<"arrhenius" | "ipl">("arrhenius");

  const [arrh, setArrh] = useState({ activationEnergy: "1.0", testTemp: "85", useTemp: "25", });
  const [ipl,  setIpl]  = useState({ stressExponent: "4", testStress: "10", useStress: "3", });
  const [common, setCommon] = useState({ testLife: "1000", failureCount: "3", sampleSize: "10" });

  const [result, setResult] = useState<AltResult | null>(null);
  const [loading, setLoading] = useState(false);

  const setA = (k: string, v: string) => setArrh(p => ({ ...p, [k]: v }));
  const setI = (k: string, v: string) => setIpl(p => ({ ...p, [k]: v }));
  const setC = (k: string, v: string) => setCommon(p => ({ ...p, [k]: v }));

  const calculate = async () => {
    setLoading(true);
    try {
      const body: any = {
        model,
        testLife: parseFloat(common.testLife),
        failureCount: parseInt(common.failureCount),
        sampleSize: parseInt(common.sampleSize),
      };
      if (model === "arrhenius") {
        body.activationEnergy = parseFloat(arrh.activationEnergy);
        body.testTemp = parseFloat(arrh.testTemp);
        body.useTemp = parseFloat(arrh.useTemp);
      } else {
        body.stressExponent = parseFloat(ipl.stressExponent);
        body.testStress = parseFloat(ipl.testStress);
        body.useStress = parseFloat(ipl.useStress);
      }
      const res = await fetch("/api/calc/alt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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

  const testX = model === "arrhenius" ? parseFloat(arrh.testTemp) : parseFloat(ipl.testStress);
  const useX  = model === "arrhenius" ? parseFloat(arrh.useTemp)  : parseFloat(ipl.useStress);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/alt" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="alt"
            toolLabel="ALT"
            getCurrentSnapshot={() => ({
              config: { model, arrh, ipl, common },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { model?: typeof model; arrh?: typeof arrh; ipl?: typeof ipl; common?: typeof common };
              if (c.model) setModel(c.model);
              if (c.arrh) setArrh(c.arrh);
              if (c.ipl) setIpl(c.ipl);
              if (c.common) setCommon(c.common);
              setResult((art.results as unknown as AltResult | null) ?? null);
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Thermometer className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Accelerated Life Testing</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §IV.B</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">
              Arrhenius thermal model · Inverse Power Law (vibration / voltage / humidity)
            </p>
          </div>
          <Button onClick={calculate} disabled={loading} size="lg">
            <Calculator className="w-4 h-4 mr-2" />
            {loading ? "Calculating…" : "Calculate"}
          </Button>
        </div>

        {/* Model selector */}
        <div className="grid grid-cols-2 gap-3 max-w-md">
          {(["arrhenius", "ipl"] as const).map(m => (
            <button key={m} onClick={() => { setModel(m); setResult(null); }}
              className={cn(
                "p-3 rounded-lg border text-sm font-semibold transition-all text-left",
                model === m ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border",
              )}>
              <div className="flex items-center gap-2 mb-0.5">
                {m === "arrhenius" ? <Thermometer className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                {m === "arrhenius" ? "Arrhenius (Thermal)" : "Inverse Power Law"}
              </div>
              <div className="text-xs opacity-70 font-normal">
                {m === "arrhenius" ? "Temperature-accelerated aging" : "Vibration / voltage / humidity"}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* ── Inputs ───────────────────────────────────────────────── */}
          <div className="space-y-4">
            {/* Model-specific inputs */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" />
                {model === "arrhenius" ? "Arrhenius Parameters" : "Inverse Power Law Parameters"}
              </h2>

              {model === "arrhenius" ? (
                <div className="space-y-4">
                  <div>
                    <Label>Activation Energy E<sub>a</sub> (eV)</Label>
                    <Input className="mt-1.5 font-mono" value={arrh.activationEnergy}
                      onChange={e => setA("activationEnergy", e.target.value)} placeholder="e.g. 1.0" />
                    <p className="text-xs text-muted-foreground mt-1">Click a preset below to auto-fill.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={arrh.testTemp}
                        onChange={e => setA("testTemp", e.target.value)} placeholder="85" />
                    </div>
                    <div>
                      <Label>Use Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={arrh.useTemp}
                        onChange={e => setA("useTemp", e.target.value)} placeholder="25" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <Label>Power Law Exponent n</Label>
                    <Input className="mt-1.5 font-mono" value={ipl.stressExponent}
                      onChange={e => setI("stressExponent", e.target.value)} placeholder="e.g. 4" />
                    <p className="text-xs text-muted-foreground mt-1">AF = (S_test / S_use)<sup>n</sup>. Click a preset.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test Stress S<sub>test</sub></Label>
                      <Input className="mt-1.5 font-mono" value={ipl.testStress}
                        onChange={e => setI("testStress", e.target.value)} placeholder="e.g. 10" />
                    </div>
                    <div>
                      <Label>Use Stress S<sub>use</sub></Label>
                      <Input className="mt-1.5 font-mono" value={ipl.useStress}
                        onChange={e => setI("useStress", e.target.value)} placeholder="e.g. 3" />
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* Common test params */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-primary" /> Test Data
              </h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Duration (hrs)</Label>
                  <Input className="mt-1.5 font-mono" value={common.testLife}
                    onChange={e => setC("testLife", e.target.value)} placeholder="1000" />
                </div>
                <div>
                  <Label>Failures</Label>
                  <Input className="mt-1.5 font-mono" type="number" min={0} value={common.failureCount}
                    onChange={e => setC("failureCount", e.target.value)} placeholder="0" />
                </div>
                <div>
                  <Label>Sample Size</Label>
                  <Input className="mt-1.5 font-mono" type="number" min={1} value={common.sampleSize}
                    onChange={e => setC("sampleSize", e.target.value)} placeholder="10" />
                </div>
              </div>
            </Card>

            {/* Presets */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-3 text-sm">
                {model === "arrhenius" ? "Common Activation Energies (MIL-HDBK-217)" : "Common IPL Exponents"}
              </h2>
              <div className="space-y-1">
                {(model === "arrhenius" ? COMMON_EA : IPL_PRESETS).map((p: any) => (
                  <button key={p.label}
                    onClick={() => model === "arrhenius"
                      ? setA("activationEnergy", String(p.ea))
                      : setI("stressExponent", String(p.n))}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/40 transition-colors text-left group">
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{p.label}</span>
                    <span className="font-mono text-sm font-bold text-primary shrink-0 ml-2">
                      {model === "arrhenius" ? `${p.ea} eV` : `n = ${p.n}`}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* ── Results ─────────────────────────────────────────────── */}
          <div className="space-y-4">
            {result ? (
              <>
                {/* Key metrics */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-primary" /> Acceleration Results
                  </h2>
                  <div className="text-center p-5 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
                      Acceleration Factor (AF)
                    </div>
                    <div className="text-5xl font-bold font-mono text-primary">
                      {result.accelerationFactor.toFixed(1)}×
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {model === "arrhenius"
                        ? `At ${arrh.testTemp}°C vs ${arrh.useTemp}°C field condition`
                        : `S_test = ${ipl.testStress} vs S_use = ${ipl.useStress}`}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <ResultCard label="Equivalent Field Life"
                      value={fmtYrs(result.lifeAtUse)}
                      sub={`${fmt(result.lifeAtUse, 0)} hours`}
                      accent="emerald" />
                    {result.mtbfAtUse !== null && (
                      <ResultCard label="MTBF at Field"
                        value={fmtYrs(result.mtbfAtUse)}
                        sub={result.mtbfLower90 ? `90% CI: [${fmtYrs(result.mtbfLower90)}, ${result.mtbfUpper90 ? fmtYrs(result.mtbfUpper90) : "∞"}]` : "From observed failures"}
                        accent="blue" />
                    )}
                    {result.b10AtUse !== null && (
                      <ResultCard label="B10 Life (field)"
                        value={fmtYrs(result.b10AtUse)}
                        sub="10% of population fails"
                        accent="amber" />
                    )}
                    {result.reliability1000h !== null && (
                      <ResultCard label="R(1,000 h) field"
                        value={`${((result.reliability1000h ?? 0) * 100).toFixed(2)}%`}
                        sub="Reliability at 1,000 hours"
                        accent={result.reliability1000h >= 0.9 ? "emerald" : "red"} />
                    )}
                  </div>
                </Card>

                {/* AF Curve Chart */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4">
                    AF vs {result.xLabel} Curve
                  </h2>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={result.curvePoints} margin={{ top: 4, right: 16, bottom: 24, left: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="x" tick={AXIS_STYLE}
                        label={{ value: result.xLabel, position: "insideBottom", offset: -12, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace, monospace" }} />
                      <YAxis tick={AXIS_STYLE}
                        label={{ value: "AF (×)", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace, monospace" }} />
                      <RechartsTooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(v: any, name: string) => [
                          name === "af" ? `${Number(v).toFixed(2)}×` : fmtYrs(Number(v)),
                          name === "af" ? "AF" : "Life",
                        ]}
                        labelFormatter={(l: any) => `${result.xLabel.split(" ")[0]}: ${l}`} />
                      <ReferenceLine x={result.testX} stroke="#ef4444" strokeDasharray="5 3"
                        label={{ value: "Test", position: "top", fontSize: 10, fill: "#ef4444", fontFamily: "ui-monospace,monospace" }} />
                      <ReferenceLine x={result.useX} stroke="#22c55e" strokeDasharray="5 3"
                        label={{ value: "Use", position: "top", fontSize: 10, fill: "#22c55e", fontFamily: "ui-monospace,monospace" }} />
                      <Line type="monotone" dataKey="af" stroke="hsl(207,90%,50%)" strokeWidth={2.5}
                        dot={false} activeDot={{ r: 4 }} name="af" />
                    </LineChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-muted-foreground font-mono mt-2 text-center">
                    Red = test condition · Green = field use condition
                  </p>
                </Card>

                {/* Confidence interval note */}
                {result.mtbfLower90 && (
                  <Card className="p-4 border-border/50 bg-secondary/10">
                    <p className="text-xs text-muted-foreground font-mono leading-relaxed">
                      <strong className="text-foreground">90% Confidence Interval (Chi-squared, exponential):</strong>{" "}
                      MTBF ∈ [{fmtYrs(result.mtbfLower90)}, {result.mtbfUpper90 ? fmtYrs(result.mtbfUpper90) : "∞"}].
                      Based on {common.failureCount} failures in {common.sampleSize} units × {common.testLife} hrs.
                    </p>
                  </Card>
                )}
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[480px]">
                <Thermometer className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">
                  Select a model, enter parameters, and click Calculate to see the acceleration factor, field life estimate, and AF curve.
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ResultCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  const colors: Record<string, string> = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    blue: "text-blue-600 dark:text-blue-400",
    amber: "text-amber-600 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
  };
  return (
    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
      <div className="text-xs text-muted-foreground font-mono mb-1">{label}</div>
      <div className={cn("text-lg font-bold font-mono", colors[accent] ?? "text-foreground")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{sub}</div>
    </div>
  );
}
