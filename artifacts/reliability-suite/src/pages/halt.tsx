import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Zap, Plus, Trash2, CheckCircle, AlertTriangle, Info } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { DfrDdBanner } from "@/components/dfr-dd-banner";

interface FailureEntry {
  id: string;
  testType: "Cold Step" | "Hot Step" | "Vibration" | "Combined";
  level: string;
  failureMode: string;
  rootCause: string;
  action: string;
  status: "Open" | "Closed" | "Accepted Risk";
}

interface Limits {
  specMin: number;
  specMax: number;
  lol: number;
  uol: number;
  ldl: number;
  udl: number;
  vibSpec: number;
  vibOL: number;
  vibDL: number;
}

function MarginBadge({ value, label }: { value: number; label: string }) {
  const good = value >= 10;
  const warn = value >= 0 && value < 10;
  return (
    <div className={cn("rounded-lg border p-3 text-center", good ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50" : warn ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50" : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50")}>
      <div className={cn("text-xl font-bold font-mono", good ? "text-emerald-600 dark:text-emerald-400" : warn ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400")}>
        {value >= 0 ? "+" : ""}{value.toFixed(0)}°C
      </div>
      <div className="text-[10px] text-muted-foreground mt-0.5 font-mono uppercase">{label}</div>
    </div>
  );
}

function VibMarginBadge({ value, label }: { value: number; label: string }) {
  const good = value >= 5;
  const warn = value >= 0 && value < 5;
  return (
    <div className={cn("rounded-lg border p-3 text-center", good ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50" : warn ? "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50" : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50")}>
      <div className={cn("text-xl font-bold font-mono", good ? "text-emerald-600 dark:text-emerald-400" : warn ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400")}>
        {value >= 0 ? "+" : ""}{value.toFixed(1)} Grms
      </div>
      <div className="text-[10px] text-muted-foreground mt-0.5 font-mono uppercase">{label}</div>
    </div>
  );
}

function ThermalBar({ limits }: { limits: Limits }) {
  const min = Math.min(limits.ldl, limits.specMin) - 20;
  const max = Math.max(limits.udl, limits.specMax) + 20;
  const range = max - min;
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / range) * 100));

  const zones = [
    { from: pct(min), to: pct(limits.ldl), color: "bg-red-500/70" },
    { from: pct(limits.ldl), to: pct(limits.lol), color: "bg-amber-400/60" },
    { from: pct(limits.lol), to: pct(limits.specMin), color: "bg-amber-300/60" },
    { from: pct(limits.specMin), to: pct(limits.specMax), color: "bg-emerald-400/60" },
    { from: pct(limits.specMax), to: pct(limits.uol), color: "bg-amber-300/60" },
    { from: pct(limits.uol), to: pct(limits.udl), color: "bg-amber-400/60" },
    { from: pct(limits.udl), to: 100, color: "bg-red-500/70" },
  ];

  const markers = [
    { pct: pct(limits.ldl), label: "LDL", sub: `${limits.ldl}°C`, color: "text-red-600" },
    { pct: pct(limits.lol), label: "LOL", sub: `${limits.lol}°C`, color: "text-amber-600" },
    { pct: pct(limits.specMin), label: "Spec−", sub: `${limits.specMin}°C`, color: "text-blue-600" },
    { pct: pct(limits.specMax), label: "Spec+", sub: `${limits.specMax}°C`, color: "text-blue-600" },
    { pct: pct(limits.uol), label: "UOL", sub: `${limits.uol}°C`, color: "text-amber-600" },
    { pct: pct(limits.udl), label: "UDL", sub: `${limits.udl}°C`, color: "text-red-600" },
  ];

  return (
    <div className="space-y-2">
      <div className="relative h-8 rounded-lg overflow-hidden flex border border-border/50">
        {zones.map((z, i) => (
          <div key={i} className={cn("absolute h-full", z.color)} style={{ left: `${z.from}%`, width: `${z.to - z.from}%` }} />
        ))}
      </div>
      <div className="relative h-8">
        {markers.map((m, i) => (
          <div key={i} className="absolute flex flex-col items-center" style={{ left: `${m.pct}%`, transform: "translateX(-50%)" }}>
            <div className="w-px h-2 bg-border mb-0.5" />
            <span className={cn("text-[9px] font-bold font-mono", m.color)}>{m.label}</span>
            <span className="text-[8px] text-muted-foreground">{m.sub}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500/70 inline-block" /> Destruct zone</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-400/60 inline-block" /> Operating margin</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-300/60 inline-block" /> Design margin</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-400/60 inline-block" /> Spec range</span>
      </div>
    </div>
  );
}

const DEFAULT_LIMITS: Limits = { specMin: -40, specMax: 85, lol: -65, uol: 105, ldl: -80, udl: 125, vibSpec: 3, vibOL: 20, vibDL: 35 };

const EMPTY_FAILURE: Omit<FailureEntry, "id"> = { testType: "Cold Step", level: "", failureMode: "", rootCause: "", action: "", status: "Open" };

const STATUS_COLORS: Record<string, string> = {
  "Open": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "Closed": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  "Accepted Risk": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
};

export default function HaltPage() {
  const { toast } = useToast();
  const [product, setProduct] = useState("My Product");
  const [limits, setLimits] = useState<Limits>(DEFAULT_LIMITS);
  const [failures, setFailures] = useState<FailureEntry[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<FailureEntry, "id">>(EMPTY_FAILURE);

  const set = (k: keyof Limits, v: string) => setLimits(l => ({ ...l, [k]: parseFloat(v) || 0 }));

  const coldOpMargin = limits.specMin - limits.lol;
  const hotOpMargin = limits.uol - limits.specMax;
  const coldDstMargin = limits.specMin - limits.ldl;
  const hotDstMargin = limits.udl - limits.specMax;
  const vibOpMargin = limits.vibOL - limits.vibSpec;
  const vibDstMargin = limits.vibDL - limits.vibSpec;

  const addFailure = () => {
    if (!draft.failureMode || !draft.level) { toast({ title: "Fill in level and failure mode", variant: "destructive" }); return; }
    setFailures(f => [...f, { ...draft, id: crypto.randomUUID() }]);
    setDraft(EMPTY_FAILURE);
    setAdding(false);
  };

  const openCount = failures.filter(f => f.status === "Open").length;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/halt" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="halt"
            toolLabel="HALT"
            suggestedName={product}
            getCurrentSnapshot={() => ({
              config: { product, limits, failures },
              results: null,
            })}
            onLoad={art => {
              const c = art.config as { product?: string; limits?: Limits; failures?: FailureEntry[] };
              if (c.product) setProduct(c.product);
              if (c.limits) setLimits(c.limits);
              if (c.failures) setFailures(c.failures);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Zap className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">HALT</h1>
            <Badge variant="outline" className="font-mono text-xs">Highly Accelerated Life Testing</Badge>
            {openCount > 0 && <Badge className="bg-red-500 text-white font-mono text-xs">{openCount} Open</Badge>}
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Step-stress to find Operating & Destruct Limits — discover design weaknesses before formal qualification
          </p>
        </div>

        <div className="rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              <strong>HALT is a discovery tool, not a life predictor.</strong> Step thermal and vibration stresses until the product fails, then fix the weakness and repeat.
              The goal is to widen the gap between your specification limits and your destruct limits — building in robustness margin.
              Use ALT (Arrhenius) after HALT to quantitatively predict field life.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold">Product / Protocol</h3>
              <div className="space-y-1.5">
                <Label className="text-xs">Product / System Name</Label>
                <Input value={product} onChange={e => setProduct(e.target.value)} className="h-8 text-sm" />
              </div>
            </Card>

            <Card className="p-4 space-y-4">
              <h3 className="text-sm font-bold">Thermal Limits (°C)</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground font-mono uppercase">Spec Min</Label>
                  <Input type="number" value={limits.specMin} onChange={e => set("specMin", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground font-mono uppercase">Spec Max</Label>
                  <Input type="number" value={limits.specMax} onChange={e => set("specMax", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-amber-600 font-mono uppercase">LOL (cold)</Label>
                  <Input type="number" value={limits.lol} onChange={e => set("lol", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-amber-600 font-mono uppercase">UOL (hot)</Label>
                  <Input type="number" value={limits.uol} onChange={e => set("uol", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-red-600 font-mono uppercase">LDL (cold)</Label>
                  <Input type="number" value={limits.ldl} onChange={e => set("ldl", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-red-600 font-mono uppercase">UDL (hot)</Label>
                  <Input type="number" value={limits.udl} onChange={e => set("udl", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
              </div>
            </Card>

            <Card className="p-4 space-y-4">
              <h3 className="text-sm font-bold">Vibration Limits (Grms)</h3>
              <div className="grid grid-cols-1 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground font-mono uppercase">Spec Limit</Label>
                  <Input type="number" value={limits.vibSpec} onChange={e => set("vibSpec", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-amber-600 font-mono uppercase">Vibration Operating Limit</Label>
                  <Input type="number" value={limits.vibOL} onChange={e => set("vibOL", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-red-600 font-mono uppercase">Vibration Destruct Limit</Label>
                  <Input type="number" value={limits.vibDL} onChange={e => set("vibDL", e.target.value)} className="h-7 text-xs font-mono" />
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-bold">Thermal Limit Map</h3>
              <ThermalBar limits={limits} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <MarginBadge value={coldOpMargin} label="Cold Op Margin" />
                <MarginBadge value={hotOpMargin} label="Hot Op Margin" />
                <MarginBadge value={coldDstMargin} label="Cold Dst Margin" />
                <MarginBadge value={hotDstMargin} label="Hot Dst Margin" />
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-bold">Vibration Margin</h3>
              <div className="grid grid-cols-2 gap-3">
                <VibMarginBadge value={vibOpMargin} label="Vib Operating Margin" />
                <VibMarginBadge value={vibDstMargin} label="Vib Destruct Margin" />
              </div>
              <div className="text-xs text-muted-foreground bg-secondary/30 rounded-lg p-3">
                <strong>Rule of thumb:</strong> A world-class HALT result shows an operating margin of ≥20°C on each side and a destruct margin of ≥40°C.
                Vibration operating limit should be ≥6× the field vibration level.
              </div>
            </Card>
          </div>
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">Failure Discovery Log</h3>
              <p className="text-xs text-muted-foreground">Record every failure found during HALT — each one is a free design improvement opportunity.</p>
            </div>
            <Button size="sm" onClick={() => setAdding(true)} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Log Failure
            </Button>
          </div>

          {adding && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
              <p className="text-xs font-semibold text-primary">New Failure Entry</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-[10px] font-mono uppercase">Test Type</Label>
                  <select value={draft.testType} onChange={e => setDraft(d => ({ ...d, testType: e.target.value as FailureEntry["testType"] }))}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                    <option>Cold Step</option><option>Hot Step</option><option>Vibration</option><option>Combined</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-mono uppercase">Stress Level</Label>
                  <Input placeholder="e.g. −70°C or 25 Grms" value={draft.level} onChange={e => setDraft(d => ({ ...d, level: e.target.value }))} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-mono uppercase">Status</Label>
                  <select value={draft.status} onChange={e => setDraft(d => ({ ...d, status: e.target.value as FailureEntry["status"] }))}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                    <option>Open</option><option>Closed</option><option>Accepted Risk</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={addFailure}><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Add Entry</Button>
                <Button size="sm" variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
              </div>
            </div>
          )}

          {failures.length === 0 && !adding ? (
            <div className="text-center py-10 text-muted-foreground">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No failures logged yet. Every HALT discovers something — if it didn't, you didn't stress it enough.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/50">
                    {["Test Type", "Level", "Failure Mode", "Root Cause", "Action", "Status", ""].map(h => (
                      <th key={h} className="text-left py-2 px-2 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {failures.map(f => (
                    <tr key={f.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors">
                      <td className="py-2 px-2"><Badge variant="outline" className="text-[10px] font-mono">{f.testType}</Badge></td>
                      <td className="py-2 px-2 font-mono font-bold">{f.level}</td>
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
    </Layout>
  );
}
