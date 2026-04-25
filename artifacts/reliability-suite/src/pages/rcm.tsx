import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ListChecks, Plus, Trash2, Info } from "lucide-react";
import { FieldBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Consequence = "safety" | "operational" | "economic" | "hidden";
type Decision = "On-Condition (Predictive)" | "Scheduled Restoration / Discard" | "Failure-Finding" | "Run-to-Failure" | "Redesign";

interface RcmItem {
  id: string;
  function: string;
  failureMode: string;
  effect: string;
  consequence: Consequence;
  evident: boolean;       // hidden if false
  pfInterval: number;     // P-F interval (h), 0 = unknown
  ageRelated: boolean;    // wear-out vs random
  taskExists: boolean;    // applicable task exists?
}

const DEFAULT: RcmItem[] = [
  { id: "1", function: "Provide chilled water to chiller plant", failureMode: "Pump bearing seizure", effect: "Loss of cooling, plant trip", consequence: "operational", evident: true, pfInterval: 720, ageRelated: true, taskExists: true },
  { id: "2", function: "Detect smoke in server hall", failureMode: "Smoke detector dirty / blind", effect: "Fire undetected", consequence: "safety", evident: false, pfInterval: 0, ageRelated: false, taskExists: true },
  { id: "3", function: "Maintain drive belt tension", failureMode: "Belt fatigue crack", effect: "Drive slip → throughput loss", consequence: "economic", evident: true, pfInterval: 168, ageRelated: true, taskExists: true },
];

function decide(item: RcmItem): { decision: Decision; rationale: string } {
  // Simplified RCM decision tree (SAE JA-1011 / Moubray Logic Tree).
  if (!item.evident) {
    return item.consequence === "safety"
      ? { decision: "Failure-Finding", rationale: "Hidden + safety → mandatory failure-finding inspection." }
      : { decision: "Failure-Finding", rationale: "Hidden function → schedule failure-finding to reveal." };
  }
  if (item.consequence === "safety") {
    if (item.pfInterval > 0)
      return { decision: "On-Condition (Predictive)", rationale: "Safety + measurable P-F interval → on-condition (CBM)." };
    if (item.ageRelated)
      return { decision: "Scheduled Restoration / Discard", rationale: "Safety + age-related → restoration or discard before life limit." };
    return { decision: "Redesign", rationale: "Safety consequence with no applicable PM task → redesign required (RCM safety mandate)." };
  }
  // operational / economic
  if (item.pfInterval > 0 && item.taskExists) {
    return { decision: "On-Condition (Predictive)", rationale: "Measurable P-F interval → CBM is more cost-effective than fixed PM." };
  }
  if (item.ageRelated && item.taskExists) {
    return { decision: "Scheduled Restoration / Discard", rationale: "Age-related wear-out → time-based PM at safe-life interval." };
  }
  return { decision: "Run-to-Failure", rationale: "No effective PM task — accept and respond reactively (RCM allows for non-safety items)." };
}

const DECISION_COLORS: Record<Decision, string> = {
  "On-Condition (Predictive)": "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-300/40",
  "Scheduled Restoration / Discard": "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-300/40",
  "Failure-Finding": "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-300/40",
  "Run-to-Failure": "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300/40",
  "Redesign": "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-300/40",
};

export default function RcmPage() {
  const [items, setItems] = useState<RcmItem[]>(DEFAULT);

  const rows = useMemo(() => items.map(it => ({ ...it, ...decide(it) })), [items]);
  const buckets = useMemo(() => {
    const b: Record<Decision, number> = {
      "On-Condition (Predictive)": 0,
      "Scheduled Restoration / Discard": 0,
      "Failure-Finding": 0,
      "Run-to-Failure": 0,
      "Redesign": 0,
    };
    rows.forEach(r => { b[r.decision]++; });
    return b;
  }, [rows]);

  function add() { setItems(i => [...i, { id: crypto.randomUUID(), function: "", failureMode: "", effect: "", consequence: "operational", evident: true, pfInterval: 0, ageRelated: false, taskExists: true }]); }
  function remove(id: string) { setItems(i => i.filter(x => x.id !== id)); }
  function update(id: string, patch: Partial<RcmItem>) { setItems(i => i.map(x => x.id === id ? { ...x, ...patch } : x)); }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <FieldBanner activeHref="/rcm" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="rcm"
            toolLabel="Reliability-Centered Maintenance"
            getCurrentSnapshot={() => ({
              config: { items },
              results: {
                totalItems: rows.length,
                onCondition: buckets["On-Condition (Predictive)"],
                scheduled: buckets["Scheduled Restoration / Discard"],
                failureFinding: buckets["Failure-Finding"],
                runToFailure: buckets["Run-to-Failure"],
                redesign: buckets["Redesign"],
              },
            })}
            onLoad={art => {
              const c = art.config as { items?: RcmItem[] };
              if (c.items) setItems(c.items);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <ListChecks className="w-6 h-6 text-emerald-600" />
            <h1 className="text-3xl font-bold tracking-tight">Reliability-Centered Maintenance</h1>
            <Badge variant="outline" className="font-mono text-xs">SAE JA-1011 decision logic</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Capture function → failure mode → effect, then assign the right maintenance strategy: predictive, scheduled, failure-finding, run-to-failure, or redesign.</p>
        </div>

        <div className="rounded-lg border border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
              <strong>Worked example — washing-machine fleet (commercial laundromat):</strong> Function "spin drum at 1,200 rpm" →
              failure mode "drum-bearing seizure" → effect "machine down, customer refund". The JA-1011 logic asks: hidden? no.
              Safety/environmental? no. Operational? yes. Detectable degradation? yes (vibration rises 6–8 weeks before
              failure). → Assignment: <strong>Predictive (CBM)</strong> — install a vibration sensor and alarm on the
              fleet. Compare to "door latch micro-switch" → hidden function with safety impact → <strong>Failure-finding</strong>
              monthly test. The decision matrix groups every line into a maintenance program you can hand to operations.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {(Object.keys(buckets) as Decision[]).map(d => (
            <Card key={d} className={`p-3 border ${DECISION_COLORS[d]}`}>
              <p className="text-[10px] font-mono uppercase tracking-wider opacity-80">{d}</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{buckets[d]}</p>
            </Card>
          ))}
        </div>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">RCM Worksheet</h3>
            <Button size="sm" variant="outline" onClick={add}><Plus className="w-3.5 h-3.5 mr-1" />Add Item</Button>
          </div>
          <div className="space-y-3">
            {rows.map(r => (
              <div key={r.id} className="rounded-md border border-border/60 p-3 space-y-2">
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-4">
                    <Label className="text-[10px] font-mono text-muted-foreground">Function</Label>
                    <Input className="h-8 text-sm" value={r.function} onChange={e => update(r.id, { function: e.target.value })} placeholder="What it does" />
                  </div>
                  <div className="col-span-3">
                    <Label className="text-[10px] font-mono text-muted-foreground">Failure mode</Label>
                    <Input className="h-8 text-sm" value={r.failureMode} onChange={e => update(r.id, { failureMode: e.target.value })} placeholder="How it fails" />
                  </div>
                  <div className="col-span-4">
                    <Label className="text-[10px] font-mono text-muted-foreground">Effect</Label>
                    <Input className="h-8 text-sm" value={r.effect} onChange={e => update(r.id, { effect: e.target.value })} />
                  </div>
                  <div className="col-span-1">
                    <Button size="sm" variant="ghost" onClick={() => remove(r.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button>
                  </div>
                </div>
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-3">
                    <Label className="text-[10px] font-mono text-muted-foreground">Consequence</Label>
                    <Select value={r.consequence} onValueChange={v => update(r.id, { consequence: v as Consequence })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="safety">Safety</SelectItem>
                        <SelectItem value="operational">Operational</SelectItem>
                        <SelectItem value="economic">Economic</SelectItem>
                        <SelectItem value="hidden">Hidden</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-[10px] font-mono text-muted-foreground">Evident?</Label>
                    <Select value={r.evident ? "yes" : "no"} onValueChange={v => update(r.id, { evident: v === "yes" })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes (operator sees)</SelectItem>
                        <SelectItem value="no">No (hidden)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-[10px] font-mono text-muted-foreground">P-F interval (h)</Label>
                    <Input className="h-8 text-xs font-mono" type="number" value={r.pfInterval} onChange={e => update(r.id, { pfInterval: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-[10px] font-mono text-muted-foreground">Age-related?</Label>
                    <Select value={r.ageRelated ? "yes" : "no"} onValueChange={v => update(r.id, { ageRelated: v === "yes" })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="yes">Yes</SelectItem><SelectItem value="no">No</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-[10px] font-mono text-muted-foreground">PM task exists?</Label>
                    <Select value={r.taskExists ? "yes" : "no"} onValueChange={v => update(r.id, { taskExists: v === "yes" })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="yes">Yes</SelectItem><SelectItem value="no">No</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div className={`rounded-md border px-3 py-2 ${DECISION_COLORS[r.decision]}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">→ {r.decision}</span>
                  </div>
                  <p className="text-[11px] mt-1 opacity-90">{r.rationale}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Layout>
  );
}
