import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Receipt, Plus, Trash2, Info } from "lucide-react";
import { FieldBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Scatter, ScatterChart, Legend } from "recharts";
import { Textarea } from "@/components/ui/textarea";

interface Unit {
  id: string;
  name: string;
  censorTime: number; // observation end (h)
  events: string;     // comma-separated event times
}

const DEFAULT_UNITS: Unit[] = [
  { id: "1", name: "Unit-001", censorTime: 8000, events: "1200, 3400, 5800" },
  { id: "2", name: "Unit-002", censorTime: 8000, events: "950, 2100, 4500, 7100" },
  { id: "3", name: "Unit-003", censorTime: 8000, events: "2200, 6700" },
  { id: "4", name: "Unit-004", censorTime: 6500, events: "" },
  { id: "5", name: "Unit-005", censorTime: 8000, events: "1500, 3800, 5200, 7800" },
];

interface Event { unit: string; t: number; }

function parseEvents(units: Unit[]): { events: Event[]; censorTimes: number[] } {
  const events: Event[] = [];
  const censorTimes: number[] = [];
  for (const u of units) {
    censorTimes.push(u.censorTime);
    const parts = u.events.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
    for (const p of parts) {
      const t = parseFloat(p);
      if (Number.isFinite(t) && t >= 0 && t <= u.censorTime) events.push({ unit: u.name, t });
    }
  }
  return { events, censorTimes };
}

// Mean Cumulative Function (MCF) — Nelson-Aalen recurrence estimate.
// At each unique event time t_i, with d_i events and n_i units still under observation (censorTime >= t_i),
//   ΔMCF = d_i / n_i,   MCF(t) = Σ ΔMCF_i for t_i ≤ t
function computeMcf(events: Event[], censorTimes: number[]) {
  if (events.length === 0) return { points: [], finalMcf: 0, totalEvents: 0 };
  const sortedT = [...new Set(events.map(e => e.t))].sort((a, b) => a - b);
  const points: { t: number; mcf: number; n: number }[] = [{ t: 0, mcf: 0, n: censorTimes.length }];
  let mcf = 0;
  for (const t of sortedT) {
    const d = events.filter(e => e.t === t).length;
    const n = censorTimes.filter(c => c >= t).length;
    if (n > 0) mcf += d / n;
    points.push({ t, mcf, n });
  }
  const lastCensor = Math.max(...censorTimes);
  points.push({ t: lastCensor, mcf, n: 0 });
  return { points, finalMcf: mcf, totalEvents: events.length };
}

// NHPP power-law (Crow-AMSAA) fit on cumulative events — uses pooled events as if from a single super-process.
// N(t) = λ · t^β,  ln N = ln λ + β · ln t
function fitPowerLaw(events: Event[], censorMax: number) {
  if (events.length < 2) return { lambda: NaN, beta: NaN };
  const sorted = [...events].sort((a, b) => a.t - b.t);
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].t <= 0) continue;
    xs.push(Math.log(sorted[i].t));
    ys.push(Math.log(i + 1));
  }
  const n = xs.length;
  if (n < 2) return { lambda: NaN, beta: NaN };
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - meanX) * (ys[i] - meanY); den += (xs[i] - meanX) ** 2; }
  const beta = den > 0 ? num / den : NaN;
  const lnLambda = meanY - beta * meanX;
  void censorMax;
  return { lambda: Math.exp(lnLambda), beta };
}

export default function WarrantyMcfPage() {
  const [units, setUnits] = useState<Unit[]>(DEFAULT_UNITS);
  const [unitsShipped, setUnitsShipped] = useState("10000");
  const [costPerEvent, setCostPerEvent] = useState("85");

  const result = useMemo(() => {
    const { events, censorTimes } = parseEvents(units);
    const mcfData = computeMcf(events, censorTimes);
    const fit = fitPowerLaw(events, Math.max(...censorTimes, 0));
    const N = parseFloat(unitsShipped);
    const C = parseFloat(costPerEvent);
    const expectedClaims = N * mcfData.finalMcf;
    const expectedCost = expectedClaims * C;
    return { ...mcfData, fit, expectedClaims, expectedCost, eventScatter: events.map(e => ({ t: e.t, unit: e.unit })) };
  }, [units, unitsShipped, costPerEvent]);

  function addUnit() { setUnits(u => [...u, { id: crypto.randomUUID(), name: `Unit-${String(u.length + 1).padStart(3, "0")}`, censorTime: 8000, events: "" }]); }
  function removeUnit(id: string) { setUnits(u => u.filter(x => x.id !== id)); }
  function updateUnit(id: string, patch: Partial<Unit>) { setUnits(u => u.map(x => x.id === id ? { ...x, ...patch } : x)); }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <FieldBanner activeHref="/warranty-mcf" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="warranty-mcf"
            toolLabel="Warranty / MCF Analysis"
            getCurrentSnapshot={() => ({
              config: { units, unitsShipped, costPerEvent },
              results: { finalMcf: result.finalMcf, totalEvents: result.totalEvents, beta: result.fit.beta, lambda: result.fit.lambda, expectedClaims: result.expectedClaims, expectedCost: result.expectedCost },
            })}
            onLoad={art => {
              const c = art.config as { units?: Unit[]; unitsShipped?: string; costPerEvent?: string };
              if (c.units) setUnits(c.units);
              if (c.unitsShipped !== undefined) setUnitsShipped(c.unitsShipped);
              if (c.costPerEvent !== undefined) setCostPerEvent(c.costPerEvent);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Receipt className="w-6 h-6 text-rose-600" />
            <h1 className="text-3xl font-bold tracking-tight">Warranty / MCF Analysis</h1>
            <Badge variant="outline" className="font-mono text-xs">Repairable systems · Mean Cumulative Function</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Estimate field event rates from repairable units with Nelson-Aalen MCF and Crow-AMSAA NHPP fit. Project warranty claims and cost.</p>
        </div>

        <div className="rounded-lg border border-rose-200/60 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
              <strong>Worked example — washing-machine warranty fleet:</strong> 200 units shipped 24 months ago, each one a
              <em> repairable</em> system (you fix the failure, the unit stays in service). Log the months at which each event
              happens. Nelson-Aalen MCF gives an unbiased step plot of expected events per unit vs age — a curve that bends
              upward signals wear-out (β &gt; 1), a straight line is constant rate, downward is reliability growth. Crow-AMSAA
              fits μ(t) = λ·t<sup>β</sup>, projects 36-month claims, and at $180/claim warranty cost gives you the
              accrual you owe finance.
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <h3 className="text-sm font-bold">Fleet Parameters</h3>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Units Shipped</Label>
              <Input className="mt-1.5 font-mono" value={unitsShipped} onChange={e => setUnitsShipped(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Cost per Service Event ($)</Label>
              <Input className="mt-1.5 font-mono" value={costPerEvent} onChange={e => setCostPerEvent(e.target.value)} />
            </div>
            <div className="rounded-md bg-rose-50 dark:bg-rose-950/30 p-3 text-[11px] text-rose-900 dark:text-rose-200 leading-snug">
              <Info className="w-3 h-3 inline mr-1" />
              Enter event times (h) per unit. Each unit's <em>censor time</em> is when observation ended (e.g. warranty horizon).
            </div>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Sample Units</h3>
              <Button size="sm" variant="outline" onClick={addUnit}><Plus className="w-3.5 h-3.5 mr-1" />Add Unit</Button>
            </div>
            <div className="space-y-2">
              {units.map(u => (
                <div key={u.id} className="rounded-md border border-border/60 p-3 space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-3">
                      <Label className="text-[10px] font-mono text-muted-foreground">Unit name</Label>
                      <Input className="h-8 text-sm" value={u.name} onChange={e => updateUnit(u.id, { name: e.target.value })} />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-[10px] font-mono text-muted-foreground">Censor (h)</Label>
                      <Input className="h-8 text-xs font-mono" type="number" value={u.censorTime} onChange={e => updateUnit(u.id, { censorTime: parseFloat(e.target.value) || 0 })} />
                    </div>
                    <div className="col-span-6">
                      <Label className="text-[10px] font-mono text-muted-foreground">Event times (comma-separated)</Label>
                      <Textarea className="h-8 min-h-8 text-xs font-mono py-1" rows={1} value={u.events} onChange={e => updateUnit(u.id, { events: e.target.value })} />
                    </div>
                    <div className="col-span-1">
                      <Button size="sm" variant="ghost" onClick={() => removeUnit(u.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          {[
            { label: "Total Events Observed", value: result.totalEvents, color: "text-foreground" },
            { label: "MCF at Censor Time", value: result.finalMcf.toFixed(3), color: "text-rose-600" },
            { label: "Crow-AMSAA β", value: Number.isFinite(result.fit.beta) ? result.fit.beta.toFixed(3) : "—", color: result.fit.beta > 1 ? "text-rose-600" : "text-emerald-600" },
            { label: "Trend", value: !Number.isFinite(result.fit.beta) ? "—" : result.fit.beta > 1.1 ? "Worsening" : result.fit.beta < 0.9 ? "Improving" : "Stable", color: "text-amber-600" },
          ].map(s => (
            <Card key={s.label} className="p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${s.color}`}>{s.value}</p>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Fleet warranty projection</h3>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Expected Claims (fleet)</p>
              <p className="text-3xl font-bold text-rose-600 tabular-nums mt-1">{result.expectedClaims.toFixed(0)}</p>
              <p className="text-[10px] text-muted-foreground mt-1 font-mono">= units shipped × MCF</p>
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Expected Warranty Cost</p>
              <p className="text-3xl font-bold text-amber-600 tabular-nums mt-1">${result.expectedCost.toFixed(0)}</p>
            </div>
          </div>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Mean Cumulative Function</h3>
            <div className="h-64">
              <ResponsiveContainer><LineChart data={result.points}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="t" fontSize={10} tickFormatter={v => v.toFixed(0)} />
                <YAxis fontSize={10} />
                <Tooltip formatter={(v: number) => v.toFixed(3)} />
                <Line type="stepAfter" dataKey="mcf" stroke="#dc2626" strokeWidth={2} dot={{ r: 2 }} name="MCF(t)" />
              </LineChart></ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-bold mb-3">Event scatter (per unit)</h3>
            <div className="h-64">
              <ResponsiveContainer><ScatterChart>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" dataKey="t" name="Time" fontSize={10} tickFormatter={v => v.toFixed(0)} />
                <YAxis type="category" dataKey="unit" name="Unit" fontSize={9} width={70} />
                <Tooltip />
                <Legend />
                <Scatter name="Events" data={result.eventScatter} fill="#0ea5e9" />
              </ScatterChart></ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
