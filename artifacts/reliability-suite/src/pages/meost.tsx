import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Layers, Plus, Trash2, CheckCircle, AlertTriangle, Info, ArrowUp } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";

interface Environment {
  id: string;
  name: string;
  unit: string;
  nominal: number;
  specLimit: number;
  currentLevel: number;
  maxReached: number;
}

interface FailureEntry {
  id: string;
  levels: string;
  failureMode: string;
  rootCause: string;
  action: string;
  status: "Open" | "Closed" | "Accepted Risk";
}

const DEFAULT_ENVS: Environment[] = [
  { id: "temp", name: "Temperature", unit: "°C", nominal: 25, specLimit: 85, currentLevel: 85, maxReached: 110 },
  { id: "vib", name: "Vibration", unit: "Grms", nominal: 0, specLimit: 5, currentLevel: 5, maxReached: 30 },
  { id: "humid", name: "Humidity", unit: "% RH", nominal: 50, specLimit: 85, currentLevel: 85, maxReached: 95 },
  { id: "voltage", name: "Voltage Variation", unit: "%", nominal: 0, specLimit: 10, currentLevel: 10, maxReached: 20 },
];

const STATUS_COLORS: Record<string, string> = {
  "Open": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "Closed": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  "Accepted Risk": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
};

function OverstressMeter({ env }: { env: Environment }) {
  const osf = env.specLimit > 0 ? env.maxReached / env.specLimit : 0;
  const good = osf >= 2;
  const warn = osf >= 1.3 && osf < 2;
  const barPct = Math.min(100, (osf / 4) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">{env.name}</span>
        <span className={cn("text-xs font-bold font-mono", good ? "text-emerald-600" : warn ? "text-amber-600" : "text-red-600")}>
          OSF {osf.toFixed(1)}×
        </span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", good ? "bg-emerald-500" : warn ? "bg-amber-500" : "bg-red-500")}
          style={{ width: `${barPct}%` }} />
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
        <span>Spec: {env.specLimit}{env.unit}</span>
        <span>Max: {env.maxReached}{env.unit}</span>
      </div>
    </div>
  );
}

const EMPTY_FAILURE: Omit<FailureEntry, "id"> = { levels: "", failureMode: "", rootCause: "", action: "", status: "Open" };

export default function MeostPage() {
  const { toast } = useToast();
  const [product, setProduct] = useState("My Product");
  const [envs, setEnvs] = useState<Environment[]>(DEFAULT_ENVS);
  const [failures, setFailures] = useState<FailureEntry[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<FailureEntry, "id">>(EMPTY_FAILURE);

  const updateEnv = (id: string, field: keyof Environment, value: string | number) => {
    setEnvs(es => es.map(e => e.id === id ? { ...e, [field]: typeof value === "string" ? parseFloat(value) || 0 : value } : e));
  };

  const compositeOSF = envs.reduce((acc, e) => acc * (e.specLimit > 0 ? e.maxReached / e.specLimit : 1), 1);
  const openCount = failures.filter(f => f.status === "Open").length;

  const addFailure = () => {
    if (!draft.failureMode) { toast({ title: "Enter a failure mode description", variant: "destructive" }); return; }
    setFailures(f => [...f, { ...draft, id: crypto.randomUUID() }]);
    setDraft(EMPTY_FAILURE);
    setAdding(false);
  };

  const compositeGood = compositeOSF >= 8;
  const compositeWarn = compositeOSF >= 3 && compositeOSF < 8;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/meost" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="meost"
            toolLabel="MEOST"
            suggestedName={product}
            getCurrentSnapshot={() => ({
              config: { product, envs, failures },
              results: null,
            })}
            onLoad={art => {
              const c = art.config as { product?: string; envs?: Environment[]; failures?: FailureEntry[] };
              if (c.product) setProduct(c.product);
              if (c.envs) setEnvs(c.envs);
              if (c.failures) setFailures(c.failures);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Layers className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">MEOST</h1>
            <Badge variant="outline" className="font-mono text-xs">Multiple Environment OverStress Testing</Badge>
            {openCount > 0 && <Badge className="bg-red-500 text-white font-mono text-xs">{openCount} Open</Badge>}
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Apply all stresses simultaneously — temperature, vibration, humidity, voltage — to find combined-environment weaknesses
          </p>
        </div>

        <div className="rounded-lg border border-teal-200/60 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed space-y-1">
              <p><strong>MEOST (Dr. Keki Bhote, 1990s):</strong> Unlike HALT which steps one stress at a time, MEOST applies all environments simultaneously.
                Many field failures only occur when multiple stresses combine — MEOST finds these synergistic failure modes that single-environment tests miss.</p>
              <p><strong>Overstress Factor (OSF):</strong> Each environment is stressed beyond its spec limit. The Composite OSF (product of all individual OSFs) should be ≥8× for world-class robustness.</p>

            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold">Product / Protocol</h3>
              <div className="space-y-1.5">
                <Label className="text-xs">Product / System Name</Label>
                <Input value={product} onChange={e => setProduct(e.target.value)} className="h-8 text-sm" />
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-bold">Composite Overstress Factor</h3>
              <div className="text-center py-2">
                <div className={cn("text-5xl font-bold font-mono", compositeGood ? "text-emerald-600 dark:text-emerald-400" : compositeWarn ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400")}>
                  {compositeOSF.toFixed(1)}×
                </div>
                <div className="text-xs text-muted-foreground mt-1 font-mono">Composite OSF</div>
                <div className={cn("text-xs mt-2 font-semibold", compositeGood ? "text-emerald-600" : compositeWarn ? "text-amber-600" : "text-red-600")}>
                  {compositeGood ? "World-class robustness" : compositeWarn ? "Acceptable — continue improving" : "Insufficient — increase stress levels"}
                </div>
              </div>
              <div className="text-[10px] text-muted-foreground text-center italic">Target: Composite OSF ≥ 8×</div>
            </Card>

            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-bold">Per-Environment OSF</h3>
              <div className="space-y-4">
                {envs.map(env => <OverstressMeter key={env.id} env={env} />)}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Environment Configuration</h3>
                <p className="text-[10px] text-muted-foreground italic">Set the max stress level reached for each environment</p>
              </div>
              <div className="space-y-4">
                {envs.map(env => (
                  <div key={env.id} className="rounded-lg border border-border/50 bg-secondary/20 p-3 space-y-3">
                    <div className="flex items-center gap-2">
                      <ArrowUp className="w-3.5 h-3.5 text-primary" />
                      <span className="text-sm font-semibold">{env.name}</span>
                      <span className="text-[10px] text-muted-foreground font-mono ml-auto">{env.unit}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[10px] font-mono uppercase text-muted-foreground">Spec Limit</Label>
                        <Input type="number" value={env.specLimit} onChange={e => updateEnv(env.id, "specLimit", e.target.value)} className="h-7 text-xs font-mono" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] font-mono uppercase text-muted-foreground">Current Level</Label>
                        <Input type="number" value={env.currentLevel} onChange={e => updateEnv(env.id, "currentLevel", e.target.value)} className="h-7 text-xs font-mono" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] font-mono uppercase text-amber-600">Max Reached</Label>
                        <Input type="number" value={env.maxReached} onChange={e => updateEnv(env.id, "maxReached", e.target.value)} className="h-7 text-xs font-mono border-amber-300/60" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Failure Discovery Log</h3>
                  <p className="text-xs text-muted-foreground">Record failures found under combined stress — note which combination triggered each failure.</p>
                </div>
                <Button size="sm" onClick={() => setAdding(true)} className="gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Log Failure
                </Button>
              </div>

              {adding && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
                  <p className="text-xs font-semibold text-primary">New Failure Entry</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1 md:col-span-2">
                      <Label className="text-[10px] font-mono uppercase">Stress Combination at Failure</Label>
                      <Input placeholder="e.g. 105°C + 25 Grms + 90% RH" value={draft.levels} onChange={e => setDraft(d => ({ ...d, levels: e.target.value }))} className="h-8 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-mono uppercase">Failure Mode</Label>
                      <Input placeholder="What failed?" value={draft.failureMode} onChange={e => setDraft(d => ({ ...d, failureMode: e.target.value }))} className="h-8 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-mono uppercase">Root Cause</Label>
                      <Input placeholder="Why did it fail?" value={draft.rootCause} onChange={e => setDraft(d => ({ ...d, rootCause: e.target.value }))} className="h-8 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-mono uppercase">Corrective Action</Label>
                      <Input placeholder="What was changed?" value={draft.action} onChange={e => setDraft(d => ({ ...d, action: e.target.value }))} className="h-8 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-mono uppercase">Status</Label>
                      <select value={draft.status} onChange={e => setDraft(d => ({ ...d, status: e.target.value as FailureEntry["status"] }))}
                        className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                        <option>Open</option><option>Closed</option><option>Accepted Risk</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={addFailure}><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Add Entry</Button>
                    <Button size="sm" variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
                  </div>
                </div>
              )}

              {failures.length === 0 && !adding ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No failures logged. Combined environments often trigger failures that single-stress tests miss.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/50">
                        {["Stress Combination", "Failure Mode", "Root Cause", "Action", "Status", ""].map(h => (
                          <th key={h} className="text-left py-2 px-2 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {failures.map(f => (
                        <tr key={f.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors">
                          <td className="py-2 px-2 font-mono text-[11px] font-bold">{f.levels}</td>
                          <td className="py-2 px-2">{f.failureMode}</td>
                          <td className="py-2 px-2 text-muted-foreground">{f.rootCause}</td>
                          <td className="py-2 px-2 text-muted-foreground">{f.action}</td>
                          <td className="py-2 px-2">
                            <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-semibold", STATUS_COLORS[f.status])}>{f.status}</span>
                          </td>
                          <td className="py-2 px-2">
                            <button onClick={() => setFailures(fs => fs.filter(x => x.id !== f.id))} className="text-muted-foreground hover:text-destructive transition-colors">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
