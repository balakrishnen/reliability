import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dices, Plus, Trash2, Play, Info } from "lucide-react";
import { ProductPlanningBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";

type DistType = "exponential" | "weibull" | "lognormal";
type Structure = "series" | "parallel" | "k-of-n";

interface MCComp {
  id: string; name: string;
  dist: DistType;
  // exponential: λ (per hour)
  lambda: number;
  // weibull: β shape, η scale (h)
  beta: number;
  eta: number;
  // lognormal: μ (ln-h), σ
  mu: number;
  sigma: number;
}

const DEFAULT_COMPS: MCComp[] = [
  { id: "1", name: "Power Supply",  dist: "weibull",     lambda: 1e-5, beta: 2.5, eta: 50000, mu: 10, sigma: 0.5 },
  { id: "2", name: "Logic Board",   dist: "exponential", lambda: 5e-6, beta: 1, eta: 100000, mu: 0, sigma: 0 },
  { id: "3", name: "Cooling Fan",   dist: "weibull",     lambda: 1e-5, beta: 1.8, eta: 30000, mu: 0, sigma: 0 },
];

// LCG seeded RNG for repeatability.
function seededRng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function sampleTime(c: MCComp, rnd: () => number): number {
  const u = Math.max(rnd(), 1e-12);
  switch (c.dist) {
    case "exponential": return -Math.log(u) / Math.max(c.lambda, 1e-12);
    case "weibull": return c.eta * Math.pow(-Math.log(u), 1 / Math.max(c.beta, 1e-3));
    case "lognormal": {
      // Box-Muller
      const v = Math.max(rnd(), 1e-12);
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return Math.exp(c.mu + c.sigma * z);
    }
  }
}

function runMonteCarlo(comps: MCComp[], structure: Structure, k: number, missionT: number, n: number, seed: number) {
  if (comps.length === 0 || n <= 0 || missionT <= 0) {
    return { reliability: 0, mttf: 0, p10: 0, p50: 0, p90: 0, histogram: [] as { t: number; count: number }[], curve: [] as { t: number; r: number }[] };
  }
  const rnd = seededRng(seed);
  const failureTimes: number[] = [];
  let surviving = 0;
  for (let i = 0; i < n; i++) {
    const times = comps.map(c => sampleTime(c, rnd));
    let sysFail: number;
    if (structure === "series") sysFail = Math.min(...times);
    else if (structure === "parallel") sysFail = Math.max(...times);
    else {
      // k-of-n: system fails when fewer than k survive — i.e. at the (n - k + 1)th smallest failure time
      const sorted = [...times].sort((a, b) => a - b);
      const idx = times.length - k;
      sysFail = sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
    }
    failureTimes.push(sysFail);
    if (sysFail > missionT) surviving++;
  }
  const reliability = surviving / n;
  const sortedF = [...failureTimes].sort((a, b) => a - b);
  const pct = (p: number) => sortedF[Math.floor(p * sortedF.length)];
  const mttf = sortedF.reduce((a, b) => a + b, 0) / sortedF.length;

  // histogram
  const maxT = Math.min(sortedF[sortedF.length - 1], missionT * 3);
  const bins = 30;
  const binW = maxT / bins;
  const hist: { t: number; count: number }[] = Array.from({ length: bins }, (_, i) => ({ t: (i + 0.5) * binW, count: 0 }));
  for (const t of sortedF) {
    if (t > maxT) continue;
    const i = Math.min(bins - 1, Math.floor(t / binW));
    hist[i].count++;
  }
  // survival curve
  const curve: { t: number; r: number }[] = [];
  for (let i = 0; i <= 50; i++) {
    const t = (maxT * i) / 50;
    const surv = sortedF.filter(x => x > t).length / sortedF.length;
    curve.push({ t, r: surv });
  }
  return { reliability, mttf, p10: pct(0.1), p50: pct(0.5), p90: pct(0.9), histogram: hist, curve };
}

export default function MonteCarloPage() {
  const [comps, setComps] = useState<MCComp[]>(DEFAULT_COMPS);
  const [structure, setStructure] = useState<Structure>("series");
  const [k, setK] = useState("2");
  const [missionT, setMissionT] = useState("8760");
  const [trials, setTrials] = useState("10000");
  const [seed, setSeed] = useState("42");

  const result = useMemo(
    () => runMonteCarlo(comps, structure, parseInt(k) || 1, parseFloat(missionT), parseInt(trials) || 1000, parseInt(seed) || 1),
    [comps, structure, k, missionT, trials, seed]
  );

  function addComp() {
    setComps(c => [...c, { id: crypto.randomUUID(), name: `Component ${c.length + 1}`, dist: "exponential", lambda: 1e-5, beta: 1, eta: 10000, mu: 0, sigma: 0 }]);
  }
  function removeComp(id: string) { setComps(c => c.filter(x => x.id !== id)); }
  function update(id: string, patch: Partial<MCComp>) { setComps(c => c.map(x => x.id === id ? { ...x, ...patch } : x)); }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <ProductPlanningBanner activeHref="/monte-carlo" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="monte-carlo"
            toolLabel="Monte Carlo Simulation"
            getCurrentSnapshot={() => ({
              config: { comps, structure, k, missionT, trials, seed },
              results: { reliability: result.reliability, mttf: result.mttf, p10: result.p10, p50: result.p50, p90: result.p90 },
            })}
            onLoad={art => {
              const c = art.config as { comps?: MCComp[]; structure?: Structure; k?: string; missionT?: string; trials?: string; seed?: string };
              if (c.comps) setComps(c.comps);
              if (c.structure) setStructure(c.structure);
              if (c.k !== undefined) setK(c.k);
              if (c.missionT !== undefined) setMissionT(c.missionT);
              if (c.trials !== undefined) setTrials(c.trials);
              if (c.seed !== undefined) setSeed(c.seed);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Dices className="w-6 h-6 text-teal-600" />
            <h1 className="text-3xl font-bold tracking-tight">Monte Carlo Simulation</h1>
            <Badge variant="outline" className="font-mono text-xs">Stochastic system modeling</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Simulate failure-time distributions for components combined in series, parallel, or k-of-n redundancy.</p>
        </div>

        <div className="rounded-lg border border-teal-200/60 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed">
              <strong>Worked example — washing machine drainage:</strong> Two pumps in <em>parallel</em> (1-of-2 redundancy) — pump A
              Weibull(β=2.1, η=8 000 h) and pump B Weibull(β=2.3, η=7 500 h). Run 10,000 trials with mission time 5,000 h.
              The histogram of system failure times tells you the 5<sup>th</sup>-percentile (B<sub>5</sub>) life and the
              probability of completing the mission — far more informative than a deterministic R = R<sub>A</sub> + R<sub>B</sub> − R<sub>A</sub>R<sub>B</sub> point estimate.
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Structure</Label>
              <Select value={structure} onValueChange={v => setStructure(v as Structure)}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="series">Series (any fails → fail)</SelectItem>
                  <SelectItem value="parallel">Parallel (all fail → fail)</SelectItem>
                  <SelectItem value="k-of-n">k-of-n (need k surviving)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {structure === "k-of-n" && (
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">k (required)</Label>
                <Input className="mt-1.5 font-mono" value={k} onChange={e => setK(e.target.value)} />
              </div>
            )}
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Mission Time (h)</Label>
              <Input className="mt-1.5 font-mono" value={missionT} onChange={e => setMissionT(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Trials</Label>
              <Input className="mt-1.5 font-mono" value={trials} onChange={e => setTrials(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">RNG Seed</Label>
              <Input className="mt-1.5 font-mono" value={seed} onChange={e => setSeed(e.target.value)} />
            </div>
            <Button className="w-full" disabled><Play className="w-3.5 h-3.5 mr-1.5" />Auto-runs on change</Button>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Components</h3>
              <Button size="sm" variant="outline" onClick={addComp}><Plus className="w-3.5 h-3.5 mr-1" />Add</Button>
            </div>
            <div className="space-y-2">
              {comps.map(c => (
                <div key={c.id} className="rounded-md border border-border/60 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input className="flex-1 h-8 text-sm" value={c.name} onChange={e => update(c.id, { name: e.target.value })} />
                    <Select value={c.dist} onValueChange={v => update(c.id, { dist: v as DistType })}>
                      <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="exponential">Exponential</SelectItem>
                        <SelectItem value="weibull">Weibull</SelectItem>
                        <SelectItem value="lognormal">Lognormal</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button size="sm" variant="ghost" onClick={() => removeComp(c.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button>
                  </div>
                  {c.dist === "exponential" && (
                    <div><Label className="text-[10px] font-mono text-muted-foreground">λ (per hour)</Label>
                      <Input className="h-8 text-xs font-mono" type="number" step="1e-6" value={c.lambda} onChange={e => update(c.id, { lambda: parseFloat(e.target.value) || 0 })} /></div>
                  )}
                  {c.dist === "weibull" && (
                    <div className="grid grid-cols-2 gap-2">
                      <div><Label className="text-[10px] font-mono text-muted-foreground">β (shape)</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.1" value={c.beta} onChange={e => update(c.id, { beta: parseFloat(e.target.value) || 1 })} /></div>
                      <div><Label className="text-[10px] font-mono text-muted-foreground">η (scale, h)</Label>
                        <Input className="h-8 text-xs font-mono" type="number" value={c.eta} onChange={e => update(c.id, { eta: parseFloat(e.target.value) || 1 })} /></div>
                    </div>
                  )}
                  {c.dist === "lognormal" && (
                    <div className="grid grid-cols-2 gap-2">
                      <div><Label className="text-[10px] font-mono text-muted-foreground">μ (ln h)</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.1" value={c.mu} onChange={e => update(c.id, { mu: parseFloat(e.target.value) || 0 })} /></div>
                      <div><Label className="text-[10px] font-mono text-muted-foreground">σ (ln)</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.1" value={c.sigma} onChange={e => update(c.id, { sigma: parseFloat(e.target.value) || 0 })} /></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          {[
            { label: "Reliability @ Mission", value: `${(result.reliability * 100).toFixed(2)}%`, color: "text-emerald-600" },
            { label: "Mean Time to Failure", value: `${result.mttf.toFixed(0)} h`, color: "text-blue-600" },
            { label: "10th %ile", value: `${result.p10.toFixed(0)} h`, color: "text-amber-600" },
            { label: "Median (50th)", value: `${result.p50.toFixed(0)} h`, color: "text-cyan-600" },
          ].map(s => (
            <Card key={s.label} className="p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${s.color}`}>{s.value}</p>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Failure-time histogram</h3>
            <div className="h-64">
              <ResponsiveContainer><BarChart data={result.histogram}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="t" tickFormatter={v => v.toFixed(0)} fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" />
              </BarChart></ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Survival curve R(t)</h3>
            <div className="h-64">
              <ResponsiveContainer><LineChart data={result.curve}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="t" tickFormatter={v => v.toFixed(0)} fontSize={10} />
                <YAxis domain={[0, 1]} fontSize={10} />
                <Tooltip formatter={(v: number) => v.toFixed(3)} />
                <Line type="monotone" dataKey="r" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart></ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
