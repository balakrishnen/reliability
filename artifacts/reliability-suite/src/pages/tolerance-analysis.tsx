import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Ruler, Plus, Trash2, Info } from "lucide-react";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";

interface Contributor {
  id: string;
  name: string;
  nominal: number;
  tol: number;        // ± tolerance (assumed 3σ if normal)
  sensitivity: number; // ∂Y/∂X
}

const DEFAULT: Contributor[] = [
  { id: "1", name: "Shaft Diameter",  nominal: 25.000, tol: 0.020, sensitivity:  1 },
  { id: "2", name: "Bushing ID",      nominal: 25.050, tol: 0.020, sensitivity: -1 },
  { id: "3", name: "Thermal Expansion", nominal: 0.005, tol: 0.003, sensitivity: 1 },
];

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}
function normCdf(z: number): number { return 0.5 * (1 + erf(z / Math.SQRT2)); }

export default function ToleranceAnalysisPage() {
  const [target, setTarget] = useState("0.050");
  const [lsl, setLsl] = useState("-0.010");
  const [usl, setUsl] = useState("0.110");
  const [contribs, setContribs] = useState<Contributor[]>(DEFAULT);

  const result = useMemo(() => {
    // Mean output Y = Σ S_i × X_i  (deviations from nominal)
    // For nominal output: this tool computes the assembly gap.  We treat each contributor's nominal as its centerline.
    let mean = 0;
    let varSum = 0;
    let worstPlus = 0;
    let worstMinus = 0;
    for (const c of contribs) {
      mean += c.sensitivity * c.nominal;
      const sigma = c.tol / 3; // tol assumed at ±3σ
      varSum += (c.sensitivity * sigma) ** 2;
      worstPlus += Math.abs(c.sensitivity) * c.tol;
      worstMinus += Math.abs(c.sensitivity) * c.tol;
    }
    const sigma = Math.sqrt(varSum);
    const rssTol = 3 * sigma; // ±3σ
    const wcTol = worstPlus;

    const tgt = parseFloat(target);
    const lo = parseFloat(lsl);
    const hi = parseFloat(usl);

    // Use tgt as centerline if user wants a different target than computed mean.
    const usedMean = Number.isFinite(tgt) ? tgt : mean;

    let cp = 0, cpk = 0, yieldPct = 0, ppmDefect = 0;
    if (sigma > 0 && Number.isFinite(lo) && Number.isFinite(hi) && hi > lo) {
      cp = (hi - lo) / (6 * sigma);
      const cpu = (hi - usedMean) / (3 * sigma);
      const cpl = (usedMean - lo) / (3 * sigma);
      cpk = Math.min(cpu, cpl);
      const pUpper = 1 - normCdf((hi - usedMean) / sigma);
      const pLower = normCdf((lo - usedMean) / sigma);
      ppmDefect = (pUpper + pLower) * 1e6;
      yieldPct = (1 - (pUpper + pLower)) * 100;
    }

    // Distribution curve
    const curve: { x: number; y: number }[] = [];
    if (sigma > 0) {
      const xMin = usedMean - 4 * sigma;
      const xMax = usedMean + 4 * sigma;
      for (let i = 0; i <= 100; i++) {
        const x = xMin + (i * (xMax - xMin)) / 100;
        const z = (x - usedMean) / sigma;
        const pdf = Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
        curve.push({ x, y: pdf });
      }
    }

    return { mean, usedMean, sigma, rssTol, wcTol, cp, cpk, yieldPct, ppmDefect, curve };
  }, [contribs, target, lsl, usl]);

  function add() { setContribs(c => [...c, { id: crypto.randomUUID(), name: `X${c.length + 1}`, nominal: 0, tol: 0.01, sensitivity: 1 }]); }
  function remove(id: string) { setContribs(c => c.filter(x => x.id !== id)); }
  function update(id: string, patch: Partial<Contributor>) { setContribs(c => c.map(x => x.id === id ? { ...x, ...patch } : x)); }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <DfrDdBanner activeHref="/tolerance-analysis" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="tolerance-analysis"
            toolLabel="Tolerance Analysis"
            getCurrentSnapshot={() => ({
              config: { target, lsl, usl, contribs },
              results: { sigma: result.sigma, rssTol: result.rssTol, wcTol: result.wcTol, cp: result.cp, cpk: result.cpk, yieldPct: result.yieldPct, ppmDefect: result.ppmDefect },
            })}
            onLoad={art => {
              const c = art.config as { target?: string; lsl?: string; usl?: string; contribs?: Contributor[] };
              if (c.target !== undefined) setTarget(c.target);
              if (c.lsl !== undefined) setLsl(c.lsl);
              if (c.usl !== undefined) setUsl(c.usl);
              if (c.contribs) setContribs(c.contribs);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Ruler className="w-6 h-6 text-cyan-600" />
            <h1 className="text-3xl font-bold tracking-tight">Tolerance Analysis</h1>
            <Badge variant="outline" className="font-mono text-xs">RSS · Worst-Case Stack-up</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Predict the assembly variation from contributor tolerances using Root-Sum-Square (statistical) and worst-case methods.</p>
        </div>

        <div className="rounded-lg border border-cyan-200/60 dark:border-cyan-900/40 bg-cyan-50/40 dark:bg-cyan-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
            <div className="text-xs text-cyan-700 dark:text-cyan-300 leading-relaxed">
              <strong>Worked example — washing-machine drum-shaft stack-up:</strong> Three contributors stack between the drum
              flange and the bearing seat — drum hub 50.00 ± 0.10 mm, shaft sleeve 40.00 ± 0.05 mm, retaining washer
              2.00 ± 0.02 mm. The worst-case tolerance is ±0.17 mm (sum of magnitudes), but the RSS estimate at 6σ is only
              ±0.112 mm. Use RSS for production planning, but verify your worst-case never violates the 0.20 mm assembly
              clearance — otherwise interference and bearing pre-load go out of spec.
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Output target (centerline)</Label>
              <Input className="mt-1.5 font-mono" value={target} onChange={e => setTarget(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Lower Spec Limit</Label>
              <Input className="mt-1.5 font-mono" value={lsl} onChange={e => setLsl(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Upper Spec Limit</Label>
              <Input className="mt-1.5 font-mono" value={usl} onChange={e => setUsl(e.target.value)} />
            </div>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Contributors (each ± tolerance is taken as 3σ)</h3>
              <Button size="sm" variant="outline" onClick={add}><Plus className="w-3.5 h-3.5 mr-1" />Add</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground border-b">
                    <th className="py-2 pr-2">Name</th><th className="py-2 pr-2">Nominal</th>
                    <th className="py-2 pr-2">± Tol (3σ)</th><th className="py-2 pr-2">Sensitivity ∂Y/∂X</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {contribs.map(c => (
                    <tr key={c.id} className="border-b border-border/40">
                      <td className="py-1 pr-2"><Input className="h-7 text-xs" value={c.name} onChange={e => update(c.id, { name: e.target.value })} /></td>
                      <td className="py-1 pr-2"><Input className="h-7 w-24 text-xs font-mono" type="number" step="0.001" value={c.nominal} onChange={e => update(c.id, { nominal: parseFloat(e.target.value) || 0 })} /></td>
                      <td className="py-1 pr-2"><Input className="h-7 w-24 text-xs font-mono" type="number" step="0.001" value={c.tol} onChange={e => update(c.id, { tol: parseFloat(e.target.value) || 0 })} /></td>
                      <td className="py-1 pr-2"><Input className="h-7 w-20 text-xs font-mono" type="number" step="0.1" value={c.sensitivity} onChange={e => update(c.id, { sensitivity: parseFloat(e.target.value) || 0 })} /></td>
                      <td className="py-1 pr-2"><Button size="sm" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          {[
            { label: "RSS ± (3σ)", value: result.rssTol.toFixed(4), color: "text-cyan-600" },
            { label: "Worst-Case ±", value: result.wcTol.toFixed(4), color: "text-amber-600" },
            { label: "Cp", value: result.cp.toFixed(2), color: "text-blue-600" },
            { label: "Cpk", value: result.cpk.toFixed(2), color: result.cpk >= 1.33 ? "text-emerald-600" : result.cpk >= 1 ? "text-amber-600" : "text-rose-600" },
            { label: "Predicted Yield", value: `${result.yieldPct.toFixed(2)}%`, color: "text-emerald-600" },
            { label: "Predicted Defects (PPM)", value: result.ppmDefect.toFixed(0), color: "text-rose-600" },
            { label: "Mean Output", value: result.usedMean.toFixed(4), color: "text-foreground" },
            { label: "σ (output)", value: result.sigma.toFixed(4), color: "text-foreground" },
          ].map(s => (
            <Card key={s.label} className="p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className={`text-xl font-bold tabular-nums mt-1 ${s.color}`}>{s.value}</p>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Output distribution vs spec limits</h3>
          <div className="h-72">
            <ResponsiveContainer><LineChart data={result.curve}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="x" tickFormatter={v => v.toFixed(3)} fontSize={10} />
              <YAxis fontSize={10} />
              <Tooltip />
              <Line type="monotone" dataKey="y" stroke="#0891b2" strokeWidth={2} dot={false} />
              <ReferenceLine x={parseFloat(lsl)} stroke="#dc2626" strokeDasharray="4 4" label={{ value: "LSL", position: "insideTopLeft", fontSize: 10 }} />
              <ReferenceLine x={parseFloat(usl)} stroke="#dc2626" strokeDasharray="4 4" label={{ value: "USL", position: "insideTopRight", fontSize: 10 }} />
              <ReferenceLine x={parseFloat(target)} stroke="#10b981" strokeDasharray="2 2" label={{ value: "Target", position: "top", fontSize: 10 }} />
            </LineChart></ResponsiveContainer>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
