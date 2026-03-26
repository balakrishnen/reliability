import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Wrench, Plus, Trash2, Calculator, BarChart3, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldBanner } from "@/components/dfr-dd-banner";

interface Component {
  id: string;
  name: string;
  failureRate: string;
  mttr: string;
  quantity: string;
}

interface MaintResult {
  systemMtbf: number;
  systemMttf: number;
  systemMttr: number;
  systemAvailability: number;
  systemUnavailability: number;
  totalFailureRate: number;
  annualFailures: number;
  downtimePerYear: number;
  uptimePerYear: number;
  componentDetails: Array<{
    name: string; quantity: number; lambda: number; mttr: number; mtbf: number; contribution: number; availability: number;
  }>;
}

function fmt(v: number, d = 2): string {
  if (!isFinite(v)) return "∞";
  if (v >= 1e6) return v.toExponential(2);
  return v.toFixed(d);
}

function fmtRate(v: number): string {
  if (v === 0) return "0";
  if (v < 1e-6) return v.toExponential(2);
  return v.toFixed(7);
}

export default function Maintainability() {
  const { toast } = useToast();
  const [components, setComponents] = useState<Component[]>([
    { id: "1", name: "Motor Assembly", failureRate: "0.0001", mttr: "4", quantity: "1" },
    { id: "2", name: "Control Board", failureRate: "0.00005", mttr: "8", quantity: "2" },
    { id: "3", name: "Sensor Module", failureRate: "0.00008", mttr: "2", quantity: "3" },
  ]);
  const [result, setResult] = useState<MaintResult | null>(null);
  const [loading, setLoading] = useState(false);

  const addComponent = () => {
    setComponents(prev => [...prev, { id: Date.now().toString(), name: `Component ${prev.length + 1}`, failureRate: "0.0001", mttr: "4", quantity: "1" }]);
  };

  const removeComponent = (id: string) => {
    if (components.length <= 1) return;
    setComponents(prev => prev.filter(c => c.id !== id));
  };

  const update = (id: string, field: keyof Omit<Component, "id">, val: string) => {
    setComponents(prev => prev.map(c => c.id === id ? { ...c, [field]: val } : c));
  };

  const calculate = async () => {
    for (const c of components) {
      if (isNaN(parseFloat(c.failureRate)) || parseFloat(c.failureRate) < 0) {
        toast({ title: "Invalid input", description: `Failure rate for "${c.name}" must be ≥ 0.`, variant: "destructive" }); return;
      }
      if (isNaN(parseFloat(c.mttr)) || parseFloat(c.mttr) < 0) {
        toast({ title: "Invalid input", description: `MTTR for "${c.name}" must be ≥ 0.`, variant: "destructive" }); return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/maintainability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ components: components.map(c => ({ name: c.name, failureRate: parseFloat(c.failureRate), mttr: parseFloat(c.mttr), quantity: parseInt(c.quantity) })) }),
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

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <FieldBanner activeHref="/maintainability" />
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Wrench className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Maintainability & Availability</h1>
            <Badge variant="outline" className="font-mono text-xs">CRE §V.C</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">System MTBF · MTTR · Availability — series reliability model with component-level breakdown</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Card className="p-5 border-border/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold flex items-center gap-2"><Wrench className="w-4 h-4 text-primary" /> System Components</h2>
                <Button size="sm" variant="outline" onClick={addComponent}><Plus className="w-3.5 h-3.5 mr-1" /> Add</Button>
              </div>
              <div className="space-y-1 mb-2">
                <div className="grid grid-cols-12 text-xs font-mono text-muted-foreground uppercase px-1">
                  <span className="col-span-4">Component</span>
                  <span className="col-span-3 text-center">λ (fail/hr)</span>
                  <span className="col-span-2 text-center">MTTR (h)</span>
                  <span className="col-span-2 text-center">Qty</span>
                  <span className="col-span-1" />
                </div>
              </div>
              <div className="space-y-2">
                {components.map(c => (
                  <div key={c.id} className="grid grid-cols-12 items-center gap-1">
                    <Input className="col-span-4 font-mono text-xs h-8" value={c.name} onChange={e => update(c.id, "name", e.target.value)} />
                    <Input className="col-span-3 font-mono text-xs h-8 text-center" value={c.failureRate} onChange={e => update(c.id, "failureRate", e.target.value)} placeholder="0.0001" />
                    <Input className="col-span-2 font-mono text-xs h-8 text-center" value={c.mttr} onChange={e => update(c.id, "mttr", e.target.value)} placeholder="4" />
                    <Input className="col-span-2 font-mono text-xs h-8 text-center" type="number" min={1} value={c.quantity} onChange={e => update(c.id, "quantity", e.target.value)} />
                    <button onClick={() => removeComponent(c.id)} disabled={components.length <= 1} className="col-span-1 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-30 flex justify-center">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-3">λ = failure rate in failures/hour · MTTR = mean time to repair in hours</p>
              <Button className="mt-4 w-full" onClick={calculate} disabled={loading}>
                <Calculator className="w-4 h-4 mr-2" />
                {loading ? "Calculating…" : "Calculate System Metrics"}
              </Button>
            </Card>
          </div>

          <div className="space-y-4">
            {result ? (
              <>
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> System Availability</h2>
                  <div className="text-center p-6 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">Inherent Availability (Ai)</div>
                    <div className={cn("text-5xl font-bold font-mono mb-1", result.systemAvailability >= 0.999 ? "text-emerald-500" : result.systemAvailability >= 0.99 ? "text-amber-500" : "text-red-500")}>
                      {(result.systemAvailability * 100).toFixed(3)}%
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2 mt-3">
                      <div className={cn("h-2 rounded-full transition-all", result.systemAvailability >= 0.999 ? "bg-emerald-500" : result.systemAvailability >= 0.99 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${result.systemAvailability * 100}%` }} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Metric label="System MTBF" value={`${fmt(result.systemMtbf / 8760, 2)} yr`} sub={`${fmt(result.systemMtbf, 0)} hrs`} accent="blue" />
                    <Metric label="System MTTR" value={`${fmt(result.systemMttr, 1)} hrs`} sub="Weighted average" accent="amber" />
                    <Metric label="Annual Failures" value={fmt(result.annualFailures, 2)} sub="Expected per year" accent={result.annualFailures < 1 ? "emerald" : "red"} />
                    <Metric label="Downtime / Year" value={`${fmt(result.downtimePerYear, 1)} hrs`} sub={`${fmt(result.uptimePerYear, 1)} hrs uptime`} accent={result.downtimePerYear < 8 ? "emerald" : "amber"} />
                  </div>
                </Card>

                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> Component Contribution</h2>
                  <div className="space-y-3">
                    {result.componentDetails.map(cd => (
                      <div key={cd.name} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{cd.name} {cd.quantity > 1 ? `(×${cd.quantity})` : ""}</span>
                          <span className="font-mono text-xs text-muted-foreground">{cd.contribution.toFixed(1)}% of failures</span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-1.5">
                          <div className={cn("h-1.5 rounded-full", cd.contribution > 40 ? "bg-red-500" : cd.contribution > 20 ? "bg-amber-500" : "bg-primary")} style={{ width: `${Math.min(100, cd.contribution)}%` }} />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground font-mono">
                          <span>λ={fmtRate(cd.lambda)} f/hr</span>
                          <span>MTBF={cd.mtbf >= 1e6 ? cd.mtbf.toExponential(1) : fmt(cd.mtbf / 8760, 1)}yr</span>
                          <span>Avail={(cd.availability * 100).toFixed(3)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[400px]">
                <Wrench className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">Enter system components with failure rates and repair times, then calculate MTBF, MTTR, and availability.</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function Metric({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  const col: Record<string, string> = { emerald: "text-emerald-600 dark:text-emerald-400", blue: "text-blue-600 dark:text-blue-400", amber: "text-amber-600 dark:text-amber-400", red: "text-red-600 dark:text-red-400" };
  return (
    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
      <div className="text-xs text-muted-foreground font-mono mb-1">{label}</div>
      <div className={cn("text-lg font-bold font-mono", col[accent] ?? "")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
    </div>
  );
}
