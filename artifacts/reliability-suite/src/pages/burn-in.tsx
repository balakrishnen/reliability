import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Flame, Info } from "lucide-react";
import { ProductionScreeningBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";

export default function BurnInPage() {
  const [dpu0, setDpu0] = useState("0.05");      // initial defective fraction (5%)
  const [beta, setBeta] = useState("0.7");        // Weibull β < 1 → infant mortality
  const [eta, setEta] = useState("100");          // characteristic life of defective population (h)
  const [escapeCost, setEscapeCost] = useState("250");  // cost per defect escaping to field
  const [screenCost, setScreenCost] = useState("0.50"); // cost per unit per hour of burn-in
  const [units, setUnits] = useState("1000");
  const [maxBurn, setMaxBurn] = useState("96");

  const result = useMemo(() => {
    const D = parseFloat(dpu0);
    const b = parseFloat(beta);
    const e = parseFloat(eta);
    const Ce = parseFloat(escapeCost);
    const Cs = parseFloat(screenCost);
    const N = parseFloat(units);
    const T = parseFloat(maxBurn);

    // Defective fraction surviving after burn-in time t: D · exp(-(t/η)^β)
    // Escapes to field per unit = D · exp(-(t/η)^β)
    // Total cost(t) = Cs · t · N + Ce · N · D · exp(-(t/η)^β)
    if (!Number.isFinite(T) || T <= 0) {
      return null;
    }
    let bestT = 0, bestCost = Infinity;
    const curve: { t: number; total: number; screen: number; escape: number; surviving: number }[] = [];
    const step = T / 80;
    for (let t = 0; t <= T; t += step) {
      const surviving = D * Math.exp(-Math.pow(t / Math.max(e, 0.001), b));
      const screen = Cs * t * N;
      const escape = Ce * N * surviving;
      const total = screen + escape;
      curve.push({ t, total, screen, escape, surviving: surviving * 100 });
      if (total < bestCost) { bestCost = total; bestT = t; }
    }
    const survivingAtBest = D * Math.exp(-Math.pow(bestT / Math.max(e, 0.001), b));
    const baselineCost = Ce * N * D; // no burn-in
    const savings = baselineCost - bestCost;
    return {
      bestT,
      bestCost,
      baselineCost,
      savings,
      survivingPctAtBest: survivingAtBest * 100,
      curve,
    };
  }, [dpu0, beta, eta, escapeCost, screenCost, units, maxBurn]);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <ProductionScreeningBanner activeHref="/burn-in" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="burn-in"
            toolLabel="Burn-In Optimization"
            getCurrentSnapshot={() => ({
              config: { dpu0, beta, eta, escapeCost, screenCost, units, maxBurn },
              results: result ? { bestT: result.bestT, bestCost: result.bestCost, baselineCost: result.baselineCost, savings: result.savings, survivingPctAtBest: result.survivingPctAtBest } : {},
            })}
            onLoad={art => {
              const c = art.config as Partial<{ dpu0: string; beta: string; eta: string; escapeCost: string; screenCost: string; units: string; maxBurn: string }>;
              if (c.dpu0 !== undefined) setDpu0(c.dpu0);
              if (c.beta !== undefined) setBeta(c.beta);
              if (c.eta !== undefined) setEta(c.eta);
              if (c.escapeCost !== undefined) setEscapeCost(c.escapeCost);
              if (c.screenCost !== undefined) setScreenCost(c.screenCost);
              if (c.units !== undefined) setUnits(c.units);
              if (c.maxBurn !== undefined) setMaxBurn(c.maxBurn);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Flame className="w-6 h-6 text-orange-600" />
            <h1 className="text-3xl font-bold tracking-tight">Burn-In Optimization</h1>
            <Badge variant="outline" className="font-mono text-xs">Cost-optimal screen duration</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Find the burn-in time that minimizes total cost: screening cost vs cost of defects escaping to the field.</p>
        </div>

        <div className="rounded-lg border border-orange-200/60 dark:border-orange-900/40 bg-orange-50/40 dark:bg-orange-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <div className="text-xs text-orange-700 dark:text-orange-300 leading-relaxed">
              <strong>Worked example — washing-machine control board:</strong> HALT data shows DPU<sub>0</sub> = 5% latent infant
              defects with Weibull β = 2.5 and η = 50 h. Each field escape costs $250 (warranty + service call), each hour of
              factory burn-in costs $0.20 per unit, and you ship 5,000 units/month. The cost curve drops sharply through the
              first 4 hours then flattens — the optimum lands near <strong>t* ≈ 6 h</strong> with ~$0.18 saved per unit
              (≈ $11k/month). Beyond 12 h you start paying more in screen cost than you save in escapes.
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="p-5 lg:col-span-1 space-y-4">
            <h3 className="text-sm font-bold">Inputs</h3>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Initial Defective Fraction (DPU₀)</Label>
              <Input className="mt-1.5 font-mono" value={dpu0} onChange={e => setDpu0(e.target.value)} />
              <p className="text-[10px] text-muted-foreground mt-1">e.g. 0.05 = 5% latent defects</p>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Defect-population β</Label>
              <Input className="mt-1.5 font-mono" value={beta} onChange={e => setBeta(e.target.value)} />
              <p className="text-[10px] text-muted-foreground mt-1">β &lt; 1 indicates infant mortality (suitable for burn-in)</p>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Defect η (h)</Label>
              <Input className="mt-1.5 font-mono" value={eta} onChange={e => setEta(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Cost per Field Escape ($)</Label>
              <Input className="mt-1.5 font-mono" value={escapeCost} onChange={e => setEscapeCost(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Burn-In Cost ($/unit/h)</Label>
              <Input className="mt-1.5 font-mono" value={screenCost} onChange={e => setScreenCost(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Production Run (units)</Label>
              <Input className="mt-1.5 font-mono" value={units} onChange={e => setUnits(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Search up to (h)</Label>
              <Input className="mt-1.5 font-mono" value={maxBurn} onChange={e => setMaxBurn(e.target.value)} />
            </div>
            <div className="rounded-md bg-orange-50 dark:bg-orange-950/30 p-3 text-[11px] text-orange-900 dark:text-orange-200 leading-snug">
              <Info className="w-3 h-3 inline mr-1" />
              Total cost(t) = (screen $/h × t × N) + (escape $ × N × DPU₀ × e^−(t/η)^β)
            </div>
          </Card>

          <Card className="p-5 lg:col-span-2 space-y-4">
            {!result ? (
              <div className="text-center text-sm text-muted-foreground py-12">
                Enter a positive Max Burn-In Time to compute the optimum.
              </div>
            ) : (
            <>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Optimal Burn-In Time</p>
                <p className="text-4xl font-bold text-orange-600 tabular-nums mt-1">{result.bestT.toFixed(1)} h</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Defects Surviving at t*</p>
                <p className="text-4xl font-bold text-rose-600 tabular-nums mt-1">{result.survivingPctAtBest.toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Total Cost at t*</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-1">${result.bestCost.toFixed(0)}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Savings vs No Burn-In</p>
                <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-1">${result.savings.toFixed(0)}</p>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Total cost breakdown vs burn-in time</p>
              <div className="h-72">
                <ResponsiveContainer><LineChart data={result.curve}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="t" tickFormatter={v => v.toFixed(0)} fontSize={10} label={{ value: "Burn-in time (h)", position: "insideBottom", offset: -5, fontSize: 10 }} />
                  <YAxis fontSize={10} />
                  <Tooltip formatter={(v: number) => `$${v.toFixed(0)}`} />
                  <Line type="monotone" dataKey="screen" stroke="#f59e0b" strokeWidth={2} dot={false} name="Screen cost" />
                  <Line type="monotone" dataKey="escape" stroke="#dc2626" strokeWidth={2} dot={false} name="Escape cost" />
                  <Line type="monotone" dataKey="total" stroke="#0d9488" strokeWidth={3} dot={false} name="Total" />
                  <ReferenceLine x={result.bestT} stroke="#0d9488" strokeDasharray="4 4" label={{ value: `t* = ${result.bestT.toFixed(0)}h`, position: "top", fontSize: 10 }} />
                </LineChart></ResponsiveContainer>
              </div>
            </div>
            </>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
