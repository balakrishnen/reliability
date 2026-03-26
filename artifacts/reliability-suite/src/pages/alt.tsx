import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Thermometer, Calculator, Info, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";

interface AltResult {
  accelerationFactor: number;
  lifeAtUse: number;
  mtbfAtUse: number | null;
  b10AtUse: number | null;
  b50AtUse: number | null;
  reliability1000h: number | null;
  temperaturePoints: Array<{ temp: number; af: number; life: number }>;
}

function fmt(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined) return "—";
  if (!isFinite(v)) return "∞";
  if (v >= 1e6) return v.toExponential(2);
  return v.toFixed(digits);
}

export default function AltPage() {
  const { toast } = useToast();
  const [inputs, setInputs] = useState({
    activationEnergy: "0.7",
    testTemp: "85",
    useTemp: "25",
    testLife: "1000",
    failureCount: "3",
    sampleSize: "10",
  });
  const [result, setResult] = useState<AltResult | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setInputs(prev => ({ ...prev, [k]: v }));

  const calculate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/calc/alt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activationEnergy: parseFloat(inputs.activationEnergy),
          testTemp: parseFloat(inputs.testTemp),
          useTemp: parseFloat(inputs.useTemp),
          testLife: parseFloat(inputs.testLife),
          failureCount: parseInt(inputs.failureCount),
          sampleSize: parseInt(inputs.sampleSize),
        }),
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

  const COMMON_EA = [
    { label: "Semiconductor (electromigration)", ea: 0.5 },
    { label: "Corrosion / humidity", ea: 0.7 },
    { label: "Gate oxide integrity", ea: 0.3 },
    { label: "Polymer degradation", ea: 1.0 },
    { label: "Solder joint fatigue", ea: 0.12 },
    { label: "Ball bond failure", ea: 1.0 },
  ];

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/alt" />
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Thermometer className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Accelerated Life Testing</h1>
            <Badge variant="outline" className="font-mono text-xs">CRE §IV.B</Badge>
          </div>
          <p className="text-muted-foreground font-mono text-sm">Arrhenius thermal acceleration model — estimate field life from elevated-temperature test data</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2"><Info className="w-4 h-4 text-primary" /> Arrhenius Model Parameters</h2>
              <div className="space-y-4">
                <div>
                  <Label>Activation Energy E<sub>a</sub> (eV)</Label>
                  <Input className="mt-1.5 font-mono" value={inputs.activationEnergy} onChange={e => set("activationEnergy", e.target.value)} placeholder="e.g. 0.7" />
                  <p className="text-xs text-muted-foreground mt-1">Common range: 0.3 – 1.5 eV. See reference below.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Test Temperature (°C)</Label>
                    <Input className="mt-1.5 font-mono" value={inputs.testTemp} onChange={e => set("testTemp", e.target.value)} placeholder="85" />
                  </div>
                  <div>
                    <Label>Use Temperature (°C)</Label>
                    <Input className="mt-1.5 font-mono" value={inputs.useTemp} onChange={e => set("useTemp", e.target.value)} placeholder="25" />
                  </div>
                </div>
                <div>
                  <Label>Test Duration (hours)</Label>
                  <Input className="mt-1.5 font-mono" value={inputs.testLife} onChange={e => set("testLife", e.target.value)} placeholder="1000" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Observed Failures</Label>
                    <Input className="mt-1.5 font-mono" value={inputs.failureCount} onChange={e => set("failureCount", e.target.value)} placeholder="0" />
                  </div>
                  <div>
                    <Label>Sample Size</Label>
                    <Input className="mt-1.5 font-mono" value={inputs.sampleSize} onChange={e => set("sampleSize", e.target.value)} placeholder="10" />
                  </div>
                </div>
                <Button className="w-full" onClick={calculate} disabled={loading}>
                  <Calculator className="w-4 h-4 mr-2" />
                  {loading ? "Calculating…" : "Calculate Acceleration Factor"}
                </Button>
              </div>
            </Card>

            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-3">Common Activation Energies (MIL-HDBK-217)</h2>
              <div className="space-y-1.5">
                {COMMON_EA.map(ea => (
                  <button key={ea.ea + ea.label} onClick={() => set("activationEnergy", String(ea.ea))}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/40 transition-colors text-left group">
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{ea.label}</span>
                    <span className="font-mono text-sm font-bold text-primary">{ea.ea} eV</span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {result ? (
              <>
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2"><FlaskConical className="w-4 h-4 text-primary" /> Acceleration Results</h2>
                  <div className="text-center p-6 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">Acceleration Factor (AF)</div>
                    <div className="text-5xl font-bold font-mono text-primary">{result.accelerationFactor.toFixed(1)}×</div>
                    <div className="text-sm text-muted-foreground mt-1">At {inputs.testTemp}°C vs {inputs.useTemp}°C use condition</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <ResultCard label="Equivalent Field Life" value={`${fmt(result.lifeAtUse / 8760, 1)} yrs`} sub={`${fmt(result.lifeAtUse, 0)} hours`} accent="emerald" />
                    {result.mtbfAtUse !== null && <ResultCard label="MTBF at Use Temp" value={`${fmt(result.mtbfAtUse / 8760, 1)} yrs`} sub={`${fmt(result.mtbfAtUse, 0)} hours`} accent="blue" />}
                    {result.b10AtUse !== null && <ResultCard label="B10 Life (use)" value={`${fmt(result.b10AtUse, 0)} hrs`} sub="10% failure point" accent="amber" />}
                    {result.reliability1000h !== null && <ResultCard label="R(1000h) at use" value={`${((result.reliability1000h ?? 0) * 100).toFixed(2)}%`} sub="Reliability at 1,000 hours" accent={result.reliability1000h >= 0.9 ? "emerald" : "red"} />}
                  </div>
                </Card>

                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-3">AF vs Temperature Profile</h2>
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-3 text-xs font-mono text-muted-foreground uppercase tracking-wide px-2 mb-2">
                      <span>Temp (°C)</span><span className="text-center">AF</span><span className="text-right">Life at temp</span>
                    </div>
                    {result.temperaturePoints.filter((_, i) => i % 2 === 0).map(pt => (
                      <div key={pt.temp} className={cn("grid grid-cols-3 text-xs font-mono px-2 py-1.5 rounded", Math.round(pt.temp) === Math.round(parseFloat(inputs.useTemp)) ? "bg-primary/10 font-bold text-primary" : "hover:bg-secondary/30")}>
                        <span>{pt.temp}°C</span>
                        <span className="text-center">{pt.af.toFixed(1)}×</span>
                        <span className="text-right">{pt.life >= 8760 ? `${(pt.life / 8760).toFixed(1)} yr` : `${pt.life.toFixed(0)} h`}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[400px]">
                <Thermometer className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">
                  Enter the Arrhenius parameters and test conditions, then click Calculate to compute the acceleration factor and equivalent field life.
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ResultCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  const colors: Record<string, string> = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    blue: "text-blue-600 dark:text-blue-400",
    amber: "text-amber-600 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
  };
  return (
    <div className="p-3 rounded-lg bg-secondary/20 border border-border/40">
      <div className="text-xs text-muted-foreground font-mono mb-1">{label}</div>
      <div className={cn("text-xl font-bold font-mono", colors[accent] ?? "text-foreground")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
    </div>
  );
}
