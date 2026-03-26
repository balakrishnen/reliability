import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { GitFork, Plus, Trash2, Calculator, AlertTriangle, ShieldCheck, Info } from "lucide-react";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { cn } from "@/lib/utils";

interface BasicEvent {
  id: string;
  name: string;
  probability: string;
}

interface FtaResult {
  topEvent: string;
  topProbability: number;
  topReliability: number;
  gateType: string;
  minimalCutSets: string[][];
  importanceMeasures: Array<{ name: string; probability: number; birnbaum: number; criticality: number }>;
  eventCount: number;
}

const GATE_TYPES = [
  { value: "OR", label: "OR Gate", desc: "Top event occurs if ANY input fails" },
  { value: "AND", label: "AND Gate", desc: "Top event occurs only if ALL inputs fail" },
  { value: "KofN", label: "k-of-n Gate", desc: "Top event if at least k of n inputs fail" },
];

function fmt(v: number, digits = 4): string {
  if (v === 0) return "0";
  if (v < 1e-4) return v.toExponential(digits);
  return v.toFixed(digits);
}

export default function FaultTreeAnalysis() {
  const { toast } = useToast();
  const [topEvent, setTopEvent] = useState("System Failure");
  const [gateType, setGateType] = useState<"AND" | "OR" | "KofN">("OR");
  const [kValue, setKValue] = useState("2");
  const [events, setEvents] = useState<BasicEvent[]>([
    { id: "1", name: "Pump Failure", probability: "0.02" },
    { id: "2", name: "Valve Failure", probability: "0.05" },
    { id: "3", name: "Sensor Failure", probability: "0.03" },
  ]);
  const [result, setResult] = useState<FtaResult | null>(null);
  const [loading, setLoading] = useState(false);

  const addEvent = () => {
    setEvents(ev => [...ev, { id: Date.now().toString(), name: `Event ${ev.length + 1}`, probability: "0.01" }]);
  };

  const removeEvent = (id: string) => {
    if (events.length <= 1) return;
    setEvents(ev => ev.filter(e => e.id !== id));
  };

  const updateEvent = (id: string, field: "name" | "probability", value: string) => {
    setEvents(ev => ev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const calculate = async () => {
    for (const e of events) {
      const p = parseFloat(e.probability);
      if (isNaN(p) || p < 0 || p > 1) {
        toast({ title: "Invalid probability", description: `"${e.name}" must be between 0 and 1.`, variant: "destructive" });
        return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/fta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topEvent, gateType, kValue: parseInt(kValue), events: events.map(e => ({ name: e.name, probability: parseFloat(e.probability) })) }),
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

  const riskColor = (p: number) =>
    p >= 0.1 ? "text-red-600 dark:text-red-400" : p >= 0.01 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400";

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/fta" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <GitFork className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Fault Tree Analysis</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §II.B.1</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">Top-down deductive failure analysis — compute top-event probability & minimal cut sets</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2"><Info className="w-4 h-4 text-primary" /> Tree Structure</h2>
              <div className="space-y-4">
                <div>
                  <Label>Top Event Name</Label>
                  <Input className="mt-1.5 font-mono" value={topEvent} onChange={e => setTopEvent(e.target.value)} placeholder="e.g. System Failure" />
                </div>
                <div>
                  <Label>Gate Type</Label>
                  <div className="grid grid-cols-3 gap-2 mt-1.5">
                    {GATE_TYPES.map(g => (
                      <button key={g.value} onClick={() => setGateType(g.value as any)}
                        className={cn("text-left p-2.5 rounded-lg border text-xs transition-all", gateType === g.value ? "border-primary bg-primary/10 text-primary" : "border-border/50 hover:border-border text-muted-foreground")}>
                        <div className="font-bold mb-0.5">{g.label}</div>
                        <div className="leading-tight opacity-80">{g.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                {gateType === "KofN" && (
                  <div>
                    <Label>Minimum failures required (k)</Label>
                    <Input className="mt-1.5 font-mono w-24" type="number" min={1} max={events.length} value={kValue} onChange={e => setKValue(e.target.value)} />
                    <p className="text-xs text-muted-foreground mt-1">k of {events.length} events must fail for top event</p>
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-5 border-border/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Basic Events</h2>
                <Button size="sm" variant="outline" onClick={addEvent}><Plus className="w-3.5 h-3.5 mr-1" /> Add Event</Button>
              </div>
              <div className="space-y-2">
                {events.map(e => (
                  <div key={e.id} className="flex items-center gap-2">
                    <Input className="flex-1 font-mono text-sm" value={e.name} onChange={v => updateEvent(e.id, "name", v.target.value)} placeholder="Event name" />
                    <Input className="w-28 font-mono text-sm" value={e.probability} onChange={v => updateEvent(e.id, "probability", v.target.value)} placeholder="0.000" />
                    <button onClick={() => removeEvent(e.id)} disabled={events.length <= 1} className="text-muted-foreground hover:text-destructive transition-colors disabled:opacity-30">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground mt-1">Probability column: enter value between 0 and 1 (e.g. 0.05 = 5%)</p>
              </div>
              <Button className="mt-4 w-full" onClick={calculate} disabled={loading}>
                <Calculator className="w-4 h-4 mr-2" />
                {loading ? "Calculating…" : "Calculate Fault Tree"}
              </Button>
            </Card>
          </div>

          <div className="space-y-4">
            {result ? (
              <>
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Top Event Results</h2>
                  <div className="text-center p-6 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">{result.topEvent}</div>
                    <div className={cn("text-5xl font-bold font-mono mb-1", riskColor(result.topProbability))}>
                      {(result.topProbability * 100).toFixed(3)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Top Event Probability</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">System Reliability</div>
                      <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{(result.topReliability * 100).toFixed(4)}%</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Gate Type</div>
                      <div className="text-xl font-bold font-mono">{result.gateType}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Basic Events</div>
                      <div className="text-xl font-bold font-mono">{result.eventCount}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
                      <div className="text-xs text-muted-foreground font-mono mb-1">Minimal Cut Sets</div>
                      <div className="text-xl font-bold font-mono">{result.minimalCutSets.length}</div>
                    </div>
                  </div>
                </Card>

                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-3">Minimal Cut Sets</h2>
                  <div className="space-y-2">
                    {result.minimalCutSets.slice(0, 8).map((mcs, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/20 border border-border/40">
                        <span className="text-xs font-mono text-muted-foreground w-6">MCS{i + 1}</span>
                        <div className="flex flex-wrap gap-1">
                          {mcs.map(ev => (
                            <span key={ev} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs font-mono">{ev}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-3">Birnbaum Importance Ranking</h2>
                  <div className="space-y-2">
                    {result.importanceMeasures.map((im, i) => (
                      <div key={im.name} className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/20 transition-colors">
                        <span className="text-xs font-mono text-muted-foreground w-5">#{i + 1}</span>
                        <span className="flex-1 text-sm font-medium">{im.name}</span>
                        <div className="text-right">
                          <div className="text-xs font-mono text-muted-foreground">P={fmt(im.probability)}</div>
                          <div className={cn("text-xs font-mono font-bold", im.criticality > 0.3 ? "text-red-500" : im.criticality > 0.1 ? "text-amber-500" : "text-emerald-500")}>
                            CIM={fmt(im.criticality, 3)}
                          </div>
                        </div>
                        <div className="w-20 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, im.criticality * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-border/50 border-dashed flex flex-col items-center justify-center text-center gap-3 min-h-[400px]">
                <GitFork className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm">Define events and click Calculate to see top-event probability, minimal cut sets, and importance rankings.</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
