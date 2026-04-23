import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { BarChart3, Plus, Trash2, Info, Loader2 } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface Part { id: string; name: string; partType: string; quantity: number; lambdaOverride?: number }

interface Result {
  totalLambdaPer10e6h: number;
  lambdaPerHour: number;
  mtbfHours: number;
  mtbfYears: number;
  environment: string;
  quality: string;
  piE: number;
  piQ: number;
  partContributions: Array<{ id: string; name: string; partType: string; quantity: number; lambdaBase: number; lambdaTotal: number; contributionPct: number }>;
}

const WASHING_MACHINE_BOM: Part[] = [
  { id: "1", name: "Drum Motor (AC)", partType: "Motor", quantity: 1 },
  { id: "2", name: "Drum Bearing (front)", partType: "Bearing", quantity: 1 },
  { id: "3", name: "Drum Bearing (rear)", partType: "Bearing", quantity: 1 },
  { id: "4", name: "Door Seal", partType: "Seal / Gasket", quantity: 1 },
  { id: "5", name: "Drain Pump", partType: "Pump", quantity: 1 },
  { id: "6", name: "Water Inlet Valve", partType: "Valve", quantity: 2 },
  { id: "7", name: "Control Board (MCU)", partType: "Control Board", quantity: 1 },
  { id: "8", name: "Heating Element", partType: "Heating Element", quantity: 1 },
  { id: "9", name: "Drive Belt", partType: "Belt / Drive", quantity: 1 },
  { id: "10", name: "Water Level Sensor", partType: "Sensor", quantity: 1 },
  { id: "11", name: "Door Switch / Latch", partType: "Switch / Button", quantity: 1 },
  { id: "12", name: "Capacitor (motor start)", partType: "Capacitor", quantity: 1 },
  { id: "13", name: "Control Knob / Switch", partType: "Switch / Button", quantity: 3 },
];

const BAR_COLORS = ["hsl(207,90%,40%)", "hsl(207,80%,50%)", "hsl(207,70%,60%)", "hsl(25,90%,50%)", "hsl(25,80%,60%)", "hsl(142,72%,45%)", "hsl(142,62%,55%)"];

export default function ReliabilityPredictionPage() {
  const { toast } = useToast();
  const [parts, setParts] = useState<Part[]>(WASHING_MACHINE_BOM);
  const [environment, setEnvironment] = useState("GF — Ground Fixed (permanent install)");
  const [quality, setQuality] = useState("Commercial / Consumer");
  const [categories, setCategories] = useState<Record<string, { lambdaBase: number; description: string }>>({});
  const [envFactors, setEnvFactors] = useState<Record<string, number>>({});
  const [qualityFactors, setQualityFactors] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/calc/reliability-prediction/categories")
      .then(r => r.json())
      .then(d => {
        setCategories(d.partCategories || {});
        setEnvFactors(d.environmentFactors || {});
        setQualityFactors(d.qualityFactors || {});
      });
  }, []);

  const addPart = () => setParts(p => [...p, { id: crypto.randomUUID(), name: "New Part", partType: Object.keys(categories)[0] || "Resistor", quantity: 1 }]);
  const removePart = (id: string) => setParts(p => p.filter(x => x.id !== id));
  const updatePart = (id: string, field: keyof Part, value: string | number) => setParts(p => p.map(x => x.id === id ? { ...x, [field]: value } : x));

  const compute = async () => {
    if (parts.length === 0) { toast({ title: "Add at least one part", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/calc/reliability-prediction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parts, environment, quality }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      setResult(await res.json());
    } catch (e: any) {
      toast({ title: "Calculation error", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  const topContributors = result?.partContributions.slice(0, 8) ?? [];

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <DfrDdBanner activeHref="/reliability-prediction" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="reliability-prediction"
            toolLabel="Reliability Prediction"
            getCurrentSnapshot={() => ({
              config: { parts, environment, quality },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { parts?: Part[]; environment?: string; quality?: string };
              if (c.parts) setParts(c.parts);
              if (c.environment) setEnvironment(c.environment);
              if (c.quality) setQuality(c.quality);
              setResult((art.results as unknown as Result | null) ?? null);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <BarChart3 className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Reliability Prediction</h1>
            <Badge variant="outline" className="font-mono text-xs">Parts Count Method</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Estimate system MTBF from BOM — identify which components drive failure rate before building hardware
          </p>
        </div>

        <div className="rounded-lg border border-blue-200/60 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
              <strong>Parts Count Method (MIL-HDBK-217 style):</strong> λ_system = Σ (N_i × λ_base_i × πQ × πE). 
              MTBF = 1/λ_system. Pre-loaded with a <strong>washing machine BOM</strong> — edit quantities and types to match your design.
              Use this early in Design & Development to see if your design can meet the MTBF target before testing.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="space-y-4">
            <Card className="p-4 space-y-4">
              <h3 className="text-sm font-bold">Global Factors</h3>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-mono uppercase text-muted-foreground">Operating Environment</Label>
                <select value={environment} onChange={e => setEnvironment(e.target.value)} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  {Object.keys(envFactors).map(k => <option key={k} value={k}>{k} (×{envFactors[k]})</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-mono uppercase text-muted-foreground">Part Quality Level</Label>
                <select value={quality} onChange={e => setQuality(e.target.value)} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                  {Object.keys(qualityFactors).map(k => <option key={k} value={k}>{k} (×{qualityFactors[k]})</option>)}
                </select>
              </div>
            </Card>

            {result && (
              <Card className="p-4 space-y-3">
                <h3 className="text-sm font-bold">System Results</h3>
                <div className="space-y-2">
                  <div className="rounded-lg bg-secondary/30 p-3 text-center">
                    <div className="text-3xl font-bold font-mono text-primary">{result.mtbfHours.toFixed(0)}</div>
                    <div className="text-[10px] font-mono uppercase text-muted-foreground">MTBF (hours)</div>
                  </div>
                  <div className="rounded-lg bg-secondary/30 p-3 text-center">
                    <div className="text-xl font-bold font-mono">{result.mtbfYears.toFixed(1)}</div>
                    <div className="text-[10px] font-mono uppercase text-muted-foreground">MTBF (years)</div>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono space-y-0.5">
                    <div>λ_total = {result.totalLambdaPer10e6h.toFixed(3)} / 10⁶hr</div>
                    <div>πE = {result.piE}  ·  πQ = {result.piQ}</div>
                  </div>
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-3 space-y-6">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Bill of Materials</h3>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={addPart} className="h-7 text-xs gap-1"><Plus className="w-3 h-3" /> Add Part</Button>
                  <Button size="sm" onClick={compute} disabled={loading} className="h-7 text-xs gap-1">
                    {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                    {loading ? "Computing..." : "Compute MTBF"}
                  </Button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/50">
                      {["Part Name", "Part Type", "Qty", "λ Override (opt)", ""].map(h => (
                        <th key={h} className="text-left py-1.5 px-2 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parts.map(part => (
                      <tr key={part.id} className="border-b border-border/20 hover:bg-secondary/10">
                        <td className="py-1 px-2">
                          <Input value={part.name} onChange={e => updatePart(part.id, "name", e.target.value)} className="h-6 text-xs border-0 p-0 focus-visible:ring-0 bg-transparent" />
                        </td>
                        <td className="py-1 px-2">
                          <select value={part.partType} onChange={e => updatePart(part.id, "partType", e.target.value)} className="h-6 text-xs border border-input rounded px-1 bg-background w-full">
                            {Object.keys(categories).map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </td>
                        <td className="py-1 px-2 w-16">
                          <Input type="number" value={part.quantity} onChange={e => updatePart(part.id, "quantity", parseInt(e.target.value) || 1)} className="h-6 text-xs font-mono w-14" min={1} />
                        </td>
                        <td className="py-1 px-2 w-32">
                          <Input type="number" value={part.lambdaOverride ?? ""} onChange={e => updatePart(part.id, "lambdaOverride", e.target.value ? parseFloat(e.target.value) : undefined as any)} placeholder={categories[part.partType]?.lambdaBase?.toString() ?? ""} className="h-6 text-xs font-mono w-28" step="0.001" />
                        </td>
                        <td className="py-1 px-2">
                          <button onClick={() => removePart(part.id)} className="text-muted-foreground hover:text-destructive">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-muted-foreground italic">λ base values in failures/10⁶ hours. Leave override blank to use default category value.</p>
            </Card>

            {result && (
              <>
                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-bold">Failure Rate Contributors (Pareto)</h3>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topContributors} layout="vertical" margin={{ left: 80, right: 40, top: 5, bottom: 5 }}>
                        <XAxis type="number" tick={{ fontSize: 9, fontFamily: "monospace" }} tickFormatter={v => `${v.toFixed(1)}%`} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fontFamily: "monospace" }} width={80} />
                        <Tooltip formatter={(v: any) => [`${Number(v).toFixed(2)}%`, "Contribution"]} contentStyle={{ fontSize: 11 }} />
                        <Bar dataKey="contributionPct" name="Contribution %">
                          {topContributors.map((_, idx) => <Cell key={idx} fill={BAR_COLORS[idx % BAR_COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <h3 className="text-sm font-bold">Detailed Results</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border/50">
                          {["Part", "Type", "Qty", "λ base", "λ total (×10⁻⁶/hr)", "Contribution"].map(h => (
                            <th key={h} className="text-left py-1.5 px-2 font-mono text-[10px] uppercase text-muted-foreground">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.partContributions.map((p, i) => (
                          <tr key={p.id} className={cn("border-b border-border/20", i === 0 && "bg-primary/5")}>
                            <td className="py-1.5 px-2 font-medium">{p.name}</td>
                            <td className="py-1.5 px-2 text-muted-foreground">{p.partType}</td>
                            <td className="py-1.5 px-2 font-mono text-center">{p.quantity}</td>
                            <td className="py-1.5 px-2 font-mono">{p.lambdaBase.toFixed(4)}</td>
                            <td className="py-1.5 px-2 font-mono">{p.lambdaTotal.toFixed(4)}</td>
                            <td className="py-1.5 px-2">
                              <div className="flex items-center gap-1.5">
                                <div className="h-1.5 rounded-full bg-primary/20 flex-1 max-w-16">
                                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, p.contributionPct)}%` }} />
                                </div>
                                <span className="font-mono text-[10px]">{p.contributionPct.toFixed(1)}%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
