import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calculator, Info } from "lucide-react";
import { VVBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";

type Mode = "zero-failure" | "exponential" | "weibull";

function chiSquaredInv(p: number, df: number): number {
  // Wilson-Hilferty approximation, p in (0,1), df > 0.
  if (df <= 0) return 0;
  const t = 2 / (9 * df);
  // Inverse normal (Beasley-Springer-Moro)
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425, ph = 1 - pl;
  let q: number, r: number, z: number;
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p));
    z = (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  } else if (p <= ph) {
    q = p - 0.5; r = q*q;
    z = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    z = -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  }
  const w = 1 - t + z * Math.sqrt(t);
  return df * Math.pow(w, 3);
}

export default function SampleSizePage() {
  const [mode, setMode] = useState<Mode>("zero-failure");
  const [confidence, setConfidence] = useState("90");
  const [reliability, setReliability] = useState("0.95");
  const [missionTime, setMissionTime] = useState("1000");
  const [allowedFails, setAllowedFails] = useState("0");
  const [mtbfDemo, setMtbfDemo] = useState("5000");
  const [units, setUnits] = useState("10");
  // Weibull
  const [beta, setBeta] = useState("2.0");
  const [etaDesign, setEtaDesign] = useState("10000");

  const result = useMemo(() => {
    const C = parseFloat(confidence) / 100;
    const R = parseFloat(reliability);
    const T = parseFloat(missionTime);
    const r = parseInt(allowedFails) || 0;

    if (mode === "zero-failure") {
      // Success-run formula:  n = ln(1-C) / ln(R)   for r=0
      // Generalized for r failures: n ≈ chi2(C, 2(r+1)) / [2 · ln(1/R)]
      let n: number;
      if (r === 0) n = Math.log(1 - C) / Math.log(R);
      else {
        const chi = chiSquaredInv(C, 2 * (r + 1));
        n = chi / (2 * Math.log(1 / R));
      }
      // Curve: n vs reliability
      const curve: { r: number; n: number }[] = [];
      for (let i = 5; i <= 99; i += 2) {
        const ri = i / 100;
        const ni = r === 0 ? Math.log(1 - C) / Math.log(ri) : chiSquaredInv(C, 2 * (r + 1)) / (2 * Math.log(1 / ri));
        curve.push({ r: ri, n: ni });
      }
      return { primary: { label: "Required Sample Size n", value: Math.ceil(n) }, secondary: [
        { label: "Demonstrated Reliability", value: `${(R * 100).toFixed(2)}%` },
        { label: "Confidence Level", value: `${(C * 100).toFixed(0)}%` },
        { label: "Allowed Failures", value: r },
      ], curve, curveX: "r", curveY: "n", chartLabel: "n vs target reliability" };
    }

    if (mode === "exponential") {
      // Required test time T_test = mtbfDemo · chi2(C, 2r+2) / (2n)
      const n = parseInt(units) || 1;
      const mtbf = parseFloat(mtbfDemo);
      const chi = chiSquaredInv(C, 2 * r + 2);
      const tTest = (mtbf * chi) / (2 * n);
      const curve: { units: number; tTest: number }[] = [];
      for (let nn = 1; nn <= 50; nn++) {
        curve.push({ units: nn, tTest: (mtbf * chi) / (2 * nn) });
      }
      return { primary: { label: "Required Test Time per unit (h)", value: Math.ceil(tTest) }, secondary: [
        { label: "Total Test Time", value: `${(tTest * n).toFixed(0)} h` },
        { label: "MTBF to demonstrate", value: `${mtbf} h` },
        { label: "Confidence", value: `${(C * 100).toFixed(0)}%` },
        { label: "Units", value: n },
        { label: "Allowed Failures", value: r },
      ], curve, curveX: "units", curveY: "tTest", chartLabel: "Test time per unit vs unit count" };
    }

    // Weibull
    const b = parseFloat(beta);
    const eta = parseFloat(etaDesign);
    // Required test time per unit to demonstrate R(T) = R at confidence C with r failures, fixed β
    // T_test = η_demo · [-ln(R)]^(1/β) where η_demo solves: chi2(C, 2r+2)/2 = (n · T_test^β / η^β)
    // Simplification: equivalent test time t_eq per unit = [chi2 · η^β / (2n)]^(1/β)
    const n = parseInt(units) || 1;
    const chi = chiSquaredInv(C, 2 * r + 2);
    const tEq = Math.pow((chi * Math.pow(eta, b)) / (2 * n), 1 / b);
    const curve: { units: number; tTest: number }[] = [];
    for (let nn = 1; nn <= 30; nn++) {
      curve.push({ units: nn, tTest: Math.pow((chi * Math.pow(eta, b)) / (2 * nn), 1 / b) });
    }
    return { primary: { label: "Test time per unit (h)", value: Math.ceil(tEq) }, secondary: [
      { label: "Total Test Time", value: `${(tEq * n).toFixed(0)} h` },
      { label: "Weibull β (assumed)", value: b },
      { label: "η design (h)", value: eta },
      { label: "Mission Time", value: `${T} h` },
      { label: "Confidence", value: `${(C * 100).toFixed(0)}%` },
    ], curve, curveX: "units", curveY: "tTest", chartLabel: "Test time vs units (Weibull)" };
  }, [mode, confidence, reliability, allowedFails, missionTime, units, mtbfDemo, beta, etaDesign]);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <VVBanner activeHref="/sample-size" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="sample-size"
            toolLabel="Sample Size Calculator"
            getCurrentSnapshot={() => ({
              config: { mode, confidence, reliability, missionTime, allowedFails, mtbfDemo, units, beta, etaDesign },
              results: { primary: result.primary.value, label: result.primary.label },
            })}
            onLoad={art => {
              const c = art.config as Partial<{ mode: Mode; confidence: string; reliability: string; missionTime: string; allowedFails: string; mtbfDemo: string; units: string; beta: string; etaDesign: string }>;
              if (c.mode) setMode(c.mode);
              if (c.confidence !== undefined) setConfidence(c.confidence);
              if (c.reliability !== undefined) setReliability(c.reliability);
              if (c.missionTime !== undefined) setMissionTime(c.missionTime);
              if (c.allowedFails !== undefined) setAllowedFails(c.allowedFails);
              if (c.mtbfDemo !== undefined) setMtbfDemo(c.mtbfDemo);
              if (c.units !== undefined) setUnits(c.units);
              if (c.beta !== undefined) setBeta(c.beta);
              if (c.etaDesign !== undefined) setEtaDesign(c.etaDesign);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Calculator className="w-6 h-6 text-blue-600" />
            <h1 className="text-3xl font-bold tracking-tight">Sample Size &amp; Test Time</h1>
            <Badge variant="outline" className="font-mono text-xs">Reliability demonstration sizing</Badge>
          </div>
          <p className="text-sm text-muted-foreground">How many units (or how much test time) do you need to demonstrate a reliability target at a given confidence?</p>
        </div>

        <div className="rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              <strong>Worked example — washing-machine end-of-line proof:</strong> You need to demonstrate R = 0.95 at 90% confidence
              with zero allowed failures over a one-cycle test. Binomial sizing → n = ln(1−0.90)/ln(0.95) ≈ <strong>45 units</strong>.
              Switch to the Exponential mode if you can run for time instead of cycles: T = χ²<sub>2(r+1),0.90</sub> · MTBF<sub>req</sub> / 2.
              Use Weibull mode (β fixed from prior data) when wear-out matters. The "Test plan" panel shows the trade-off
              of n vs allowed failures r so you can pick the cheapest plan.
            </div>
          </div>
        </div>

        <Card className="p-5">
          <div className="flex flex-wrap gap-2">
            {([
              { id: "zero-failure", label: "Zero-failure (Binomial)" },
              { id: "exponential", label: "Exponential MTBF" },
              { id: "weibull", label: "Weibull (fixed β)" },
            ] as { id: Mode; label: string }[]).map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition ${mode === m.id ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:border-primary/40"}`}>
                {m.label}
              </button>
            ))}
          </div>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <h3 className="text-sm font-bold">Inputs</h3>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Confidence (%)</Label>
              <Input className="mt-1.5 font-mono" value={confidence} onChange={e => setConfidence(e.target.value)} />
            </div>
            {mode === "zero-failure" && (
              <>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Reliability (R)</Label>
                  <Input className="mt-1.5 font-mono" value={reliability} onChange={e => setReliability(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Allowed Failures</Label>
                  <Input className="mt-1.5 font-mono" value={allowedFails} onChange={e => setAllowedFails(e.target.value)} />
                </div>
              </>
            )}
            {mode === "exponential" && (
              <>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">MTBF to demonstrate (h)</Label>
                  <Input className="mt-1.5 font-mono" value={mtbfDemo} onChange={e => setMtbfDemo(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Units on test</Label>
                  <Input className="mt-1.5 font-mono" value={units} onChange={e => setUnits(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Allowed Failures</Label>
                  <Input className="mt-1.5 font-mono" value={allowedFails} onChange={e => setAllowedFails(e.target.value)} />
                </div>
              </>
            )}
            {mode === "weibull" && (
              <>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Weibull β (assumed)</Label>
                  <Input className="mt-1.5 font-mono" value={beta} onChange={e => setBeta(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Design η (characteristic life, h)</Label>
                  <Input className="mt-1.5 font-mono" value={etaDesign} onChange={e => setEtaDesign(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Mission Time (h)</Label>
                  <Input className="mt-1.5 font-mono" value={missionTime} onChange={e => setMissionTime(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Units on test</Label>
                  <Input className="mt-1.5 font-mono" value={units} onChange={e => setUnits(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Allowed Failures</Label>
                  <Input className="mt-1.5 font-mono" value={allowedFails} onChange={e => setAllowedFails(e.target.value)} />
                </div>
              </>
            )}
            <div className="rounded-md bg-blue-50 dark:bg-blue-950/30 p-3 text-[11px] text-blue-900 dark:text-blue-200 leading-snug">
              <Info className="w-3 h-3 inline mr-1" />
              {mode === "zero-failure"
                ? "Success-run / binomial: n = ln(1−C) / ln(R) for zero failures."
                : mode === "exponential"
                ? "Chi-squared: T_test = MTBF · χ²(C, 2r+2) / (2n)."
                : "Weibull (fixed β): t_test = [χ²·η^β / (2n)]^(1/β)."}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{result.primary.label}</p>
              <p className="text-5xl font-bold text-blue-600 tabular-nums mt-1">{result.primary.value}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {result.secondary.map(s => (
                <div key={s.label}>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{s.label}</p>
                  <p className="text-sm font-semibold mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">{result.chartLabel}</p>
              <div className="h-56">
                <ResponsiveContainer><LineChart data={result.curve as Array<Record<string, number>>}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey={result.curveX} fontSize={10} />
                  <YAxis fontSize={10} />
                  <Tooltip />
                  <Line type="monotone" dataKey={result.curveY} stroke="#2563eb" strokeWidth={2} dot={false} />
                  {mode === "zero-failure" && <ReferenceLine x={parseFloat(reliability)} stroke="#10b981" strokeDasharray="2 2" />}
                </LineChart></ResponsiveContainer>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
