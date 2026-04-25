import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Target, Plus, Trash2, Info } from "lucide-react";
import { ProductPlanningBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

type Method = "equal" | "arinc" | "agree" | "foo";

interface Subsystem {
  id: string;
  name: string;
  weight: number;     // ARINC complexity / failure-rate weight
  duty: number;       // AGREE operating-time fraction (0–1)
  importance: number; // AGREE importance factor (0–1)
  // FOO (Bracha) factors 1..10
  fooComplexity: number;
  fooState: number;
  fooEnv: number;
  fooMission: number;
}

const DEFAULT_SUBS: Subsystem[] = [
  { id: "1", name: "Subsystem A", weight: 0.5, duty: 1.0, importance: 1.0, fooComplexity: 5, fooState: 5, fooEnv: 5, fooMission: 5 },
  { id: "2", name: "Subsystem B", weight: 0.3, duty: 0.5, importance: 0.8, fooComplexity: 4, fooState: 6, fooEnv: 4, fooMission: 6 },
  { id: "3", name: "Subsystem C", weight: 0.2, duty: 0.8, importance: 0.6, fooComplexity: 3, fooState: 5, fooEnv: 7, fooMission: 4 },
];

interface AllocRow {
  id: string; name: string;
  rTarget: number;
  mtbfTarget: number;
  lambdaTarget: number;
  share: number;
}

function calcAllocation(method: Method, sysR: number, missionT: number, subs: Subsystem[]): AllocRow[] {
  const sysLambda = -Math.log(sysR) / missionT;
  const n = subs.length;
  if (n === 0 || sysR <= 0 || sysR >= 1 || missionT <= 0) return [];

  let shares: number[] = [];

  switch (method) {
    case "equal": {
      shares = subs.map(() => 1 / n);
      break;
    }
    case "arinc": {
      const sumW = subs.reduce((a, s) => a + (s.weight || 0), 0) || 1;
      shares = subs.map(s => (s.weight || 0) / sumW);
      break;
    }
    case "agree": {
      // λ_i ∝ n_i * t_i / w_i where n_i = complexity (weight×n), t_i = duty, w_i = importance.
      // Simplified per Birolini: allocate so total mission failure prob = 1 − R_sys.
      const factors = subs.map(s => {
        const ni = (s.weight || 0) * n;
        const ti = Math.max(s.duty, 0.001);
        const wi = Math.max(s.importance, 0.001);
        return (ni * ti) / wi;
      });
      const sumF = factors.reduce((a, b) => a + b, 0) || 1;
      shares = factors.map(f => f / sumF);
      break;
    }
    case "foo": {
      // Bracha — sum each subsystem's 4 ratings, then allocate λ proportionally.
      const ratings = subs.map(s => s.fooComplexity + s.fooState + s.fooEnv + s.fooMission);
      const sumR = ratings.reduce((a, b) => a + b, 0) || 1;
      shares = ratings.map(r => r / sumR);
      break;
    }
  }

  return subs.map((s, i) => {
    const lam = sysLambda * shares[i];
    const r = Math.exp(-lam * missionT);
    return {
      id: s.id,
      name: s.name,
      rTarget: r,
      mtbfTarget: lam > 0 ? 1 / lam : Infinity,
      lambdaTarget: lam,
      share: shares[i],
    };
  });
}

export default function ReliabilityAllocationPage() {
  const [systemR, setSystemR] = useState("0.95");
  const [missionT, setMissionT] = useState("1000");
  const [method, setMethod] = useState<Method>("arinc");
  const [subs, setSubs] = useState<Subsystem[]>(DEFAULT_SUBS);

  const sysR = parseFloat(systemR);
  const t = parseFloat(missionT);
  const rows = useMemo(() => calcAllocation(method, sysR, t, subs), [method, sysR, t, subs]);
  const sysLambda = useMemo(() => sysR > 0 && sysR < 1 ? -Math.log(sysR) / t : 0, [sysR, t]);

  function addSub() {
    setSubs(s => [...s, { id: crypto.randomUUID(), name: `Subsystem ${String.fromCharCode(65 + s.length)}`, weight: 0.1, duty: 1, importance: 1, fooComplexity: 5, fooState: 5, fooEnv: 5, fooMission: 5 }]);
  }
  function removeSub(id: string) { setSubs(s => s.filter(x => x.id !== id)); }
  function updateSub(id: string, patch: Partial<Subsystem>) {
    setSubs(s => s.map(x => x.id === id ? { ...x, ...patch } : x));
  }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <ProductPlanningBanner activeHref="/reliability-allocation" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="reliability-allocation"
            toolLabel="Reliability Allocation"
            getCurrentSnapshot={() => ({
              config: { systemR, missionT, method, subs },
              results: { rows, sysLambda },
            })}
            onLoad={art => {
              const c = art.config as { systemR?: string; missionT?: string; method?: Method; subs?: Subsystem[] };
              if (c.systemR !== undefined) setSystemR(c.systemR);
              if (c.missionT !== undefined) setMissionT(c.missionT);
              if (c.method) setMethod(c.method);
              if (c.subs) setSubs(c.subs);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Target className="w-6 h-6 text-blue-600" />
            <h1 className="text-3xl font-bold tracking-tight">Reliability Allocation</h1>
            <Badge variant="outline" className="font-mono text-xs">Top-down apportionment</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Distribute a system reliability target down to subsystems using Equal, ARINC, AGREE, or Feasibility-of-Objectives (Bracha).
          </p>
        </div>

        <div className="rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              <strong>Worked example — washing machine:</strong> System target R<sub>sys</sub> = 0.95 over a 5,000-hour mission.
              Decompose into Drum &amp; Bearing (complexity 5, importance 0.9), Motor &amp; Inverter (complexity 7, importance 0.8),
              and Control Board (complexity 3, importance 0.7). Run AGREE to weight by complexity × duty cycle, then push the
              resulting subsystem MTBF targets into your supplier specs. Adjust ω weights if a subsystem is operationally critical.
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">System Target</Label>
              <Input className="mt-1.5 font-mono" value={systemR} onChange={e => setSystemR(e.target.value)} placeholder="R_sys (0–1)" />
              <p className="text-[10px] text-muted-foreground mt-1">e.g. 0.95 = 95% reliability</p>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Mission Time (h)</Label>
              <Input className="mt-1.5 font-mono" value={missionT} onChange={e => setMissionT(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Allocation Method</Label>
              <Select value={method} onValueChange={v => setMethod(v as Method)}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="equal">Equal Apportionment</SelectItem>
                  <SelectItem value="arinc">ARINC (weighted by failure rate)</SelectItem>
                  <SelectItem value="agree">AGREE (complexity × duty / importance)</SelectItem>
                  <SelectItem value="foo">Feasibility-of-Objectives (Bracha)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md bg-blue-50 dark:bg-blue-950/30 p-3 text-[11px] text-blue-900 dark:text-blue-200 leading-snug">
              <Info className="w-3 h-3 inline mr-1" />
              System failure rate budget: <span className="font-mono font-bold">{(sysLambda * 1e6).toFixed(2)} FPMH</span>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Subsystems</h3>
              <Button size="sm" variant="outline" onClick={addSub}><Plus className="w-3.5 h-3.5 mr-1" />Add</Button>
            </div>
            <div className="space-y-2">
              {subs.map(s => (
                <div key={s.id} className="rounded-md border border-border/60 p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input className="flex-1 h-8 text-sm" value={s.name} onChange={e => updateSub(s.id, { name: e.target.value })} />
                    <Button size="sm" variant="ghost" onClick={() => removeSub(s.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button>
                  </div>
                  {method === "arinc" && (
                    <div>
                      <Label className="text-[10px] font-mono text-muted-foreground">Weight (failure-rate share, sum to 1)</Label>
                      <Input className="h-8 text-xs font-mono" type="number" step="0.05" value={s.weight} onChange={e => updateSub(s.id, { weight: parseFloat(e.target.value) || 0 })} />
                    </div>
                  )}
                  {method === "agree" && (
                    <div className="grid grid-cols-3 gap-2">
                      <div><Label className="text-[10px] font-mono text-muted-foreground">Complexity</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.1" value={s.weight} onChange={e => updateSub(s.id, { weight: parseFloat(e.target.value) || 0 })} /></div>
                      <div><Label className="text-[10px] font-mono text-muted-foreground">Duty (0–1)</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.05" value={s.duty} onChange={e => updateSub(s.id, { duty: parseFloat(e.target.value) || 0 })} /></div>
                      <div><Label className="text-[10px] font-mono text-muted-foreground">Importance</Label>
                        <Input className="h-8 text-xs font-mono" type="number" step="0.05" value={s.importance} onChange={e => updateSub(s.id, { importance: parseFloat(e.target.value) || 0 })} /></div>
                    </div>
                  )}
                  {method === "foo" && (
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        ["Complexity", "fooComplexity"],
                        ["State of art", "fooState"],
                        ["Environment", "fooEnv"],
                        ["Mission time", "fooMission"],
                      ].map(([lbl, key]) => (
                        <div key={key}>
                          <Label className="text-[10px] font-mono text-muted-foreground">{lbl} (1–10)</Label>
                          <Input className="h-8 text-xs font-mono" type="number" min="1" max="10" value={(s as unknown as Record<string, number>)[key]} onChange={e => updateSub(s.id, { [key]: parseFloat(e.target.value) || 0 } as Partial<Subsystem>)} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-5">
          <h3 className="text-sm font-bold mb-3">Allocated Targets</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground border-b">
                  <th className="py-2 pr-3">Subsystem</th>
                  <th className="py-2 pr-3">Share of λ</th>
                  <th className="py-2 pr-3">λ (FPMH)</th>
                  <th className="py-2 pr-3">MTBF (h)</th>
                  <th className="py-2 pr-3">R(mission)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b border-border/40">
                    <td className="py-2 pr-3 font-medium">{r.name}</td>
                    <td className="py-2 pr-3 font-mono">{(r.share * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3 font-mono">{(r.lambdaTarget * 1e6).toFixed(2)}</td>
                    <td className="py-2 pr-3 font-mono text-emerald-600">{Number.isFinite(r.mtbfTarget) ? r.mtbfTarget.toFixed(0) : "∞"}</td>
                    <td className="py-2 pr-3 font-mono text-blue-600">{r.rTarget.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-muted-foreground mt-3 font-mono">
            Series-system allocation: ∏ R_i = R_sys · Δ for series subsystems. Use these targets to drive component selection in Reliability Prediction.
          </p>
        </Card>
      </div>
    </Layout>
  );
}
