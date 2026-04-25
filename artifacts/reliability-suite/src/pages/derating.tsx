import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Battery, Plus, Trash2, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Standard = "naval" | "gmw" | "generic";
type PartType = "electrolytic" | "ceramic" | "resistor" | "diode" | "transistor" | "ic" | "inductor" | "connector" | "relay";

interface Part {
  id: string;
  name: string;
  type: PartType;
  applied: number;     // applied stress (V, W, A, etc.)
  rated: number;       // rated stress
  appliedTemp: number; // °C
  ratedTemp: number;   // °C
}

// Limits expressed as max allowed stress ratio (applied / rated) and max temp ratio (applied / rated absolute K).
// Sources: NAVSEA SD-18 (mil/aero), GMW3172 (auto), generic = midpoint.
const LIMITS: Record<Standard, Record<PartType, { stress: number; temp: number; note: string }>> = {
  naval: {
    electrolytic: { stress: 0.50, temp: 0.70, note: "≤ 50% V, ≤ 70% T_max" },
    ceramic:      { stress: 0.60, temp: 0.80, note: "≤ 60% V" },
    resistor:     { stress: 0.50, temp: 0.75, note: "≤ 50% P" },
    diode:        { stress: 0.50, temp: 0.75, note: "≤ 50% I_F" },
    transistor:   { stress: 0.50, temp: 0.70, note: "≤ 50% V_CE / I_C" },
    ic:           { stress: 0.80, temp: 0.85, note: "Junction T_j ≤ 85% T_max" },
    inductor:     { stress: 0.60, temp: 0.80, note: "≤ 60% I_sat" },
    connector:    { stress: 0.50, temp: 0.75, note: "≤ 50% I_rated" },
    relay:        { stress: 0.50, temp: 0.75, note: "≤ 50% contact rating" },
  },
  gmw: {
    electrolytic: { stress: 0.65, temp: 0.85, note: "Auto: ≤ 65% V" },
    ceramic:      { stress: 0.75, temp: 0.90, note: "≤ 75% V" },
    resistor:     { stress: 0.60, temp: 0.85, note: "≤ 60% P" },
    diode:        { stress: 0.65, temp: 0.85, note: "≤ 65% I_F" },
    transistor:   { stress: 0.65, temp: 0.85, note: "≤ 65% V_CE" },
    ic:           { stress: 0.85, temp: 0.90, note: "T_j ≤ 90% T_max" },
    inductor:     { stress: 0.70, temp: 0.85, note: "≤ 70% I_sat" },
    connector:    { stress: 0.60, temp: 0.85, note: "≤ 60% I_rated" },
    relay:        { stress: 0.65, temp: 0.85, note: "≤ 65% contact rating" },
  },
  generic: {
    electrolytic: { stress: 0.60, temp: 0.80, note: "Generic ≤ 60% V" },
    ceramic:      { stress: 0.70, temp: 0.85, note: "Generic ≤ 70% V" },
    resistor:     { stress: 0.55, temp: 0.80, note: "Generic ≤ 55% P" },
    diode:        { stress: 0.60, temp: 0.80, note: "Generic ≤ 60% I_F" },
    transistor:   { stress: 0.60, temp: 0.75, note: "Generic ≤ 60% V_CE" },
    ic:           { stress: 0.80, temp: 0.85, note: "Generic T_j ≤ 85% T_max" },
    inductor:     { stress: 0.65, temp: 0.80, note: "Generic ≤ 65% I_sat" },
    connector:    { stress: 0.55, temp: 0.80, note: "Generic ≤ 55% I_rated" },
    relay:        { stress: 0.55, temp: 0.80, note: "Generic ≤ 55% contact rating" },
  },
};

const DEFAULT_PARTS: Part[] = [
  { id: "1", name: "Bulk Cap C12", type: "electrolytic", applied: 12.5, rated: 16, appliedTemp: 85, ratedTemp: 105 },
  { id: "2", name: "Switch FET Q3", type: "transistor", applied: 30, rated: 60, appliedTemp: 95, ratedTemp: 150 },
  { id: "3", name: "Sense Resistor R7", type: "resistor", applied: 0.55, rated: 1.0, appliedTemp: 70, ratedTemp: 125 },
  { id: "4", name: "MCU U1", type: "ic", applied: 3.3, rated: 3.6, appliedTemp: 75, ratedTemp: 125 },
];

export default function DeratingPage() {
  const [standard, setStandard] = useState<Standard>("generic");
  const [parts, setParts] = useState<Part[]>(DEFAULT_PARTS);

  const rows = useMemo(() => parts.map(p => {
    const lim = LIMITS[standard][p.type];
    const sR = p.rated > 0 ? p.applied / p.rated : 0;
    const tR = p.ratedTemp > 0 ? p.appliedTemp / p.ratedTemp : 0;
    const stressOk = sR <= lim.stress;
    const tempOk = tR <= lim.temp;
    return { ...p, lim, stressRatio: sR, tempRatio: tR, stressOk, tempOk, ok: stressOk && tempOk };
  }), [parts, standard]);

  const failCount = rows.filter(r => !r.ok).length;
  const passCount = rows.length - failCount;

  function addPart() { setParts(p => [...p, { id: crypto.randomUUID(), name: `Part ${p.length + 1}`, type: "resistor", applied: 0.5, rated: 1, appliedTemp: 70, ratedTemp: 125 }]); }
  function removePart(id: string) { setParts(p => p.filter(x => x.id !== id)); }
  function updatePart(id: string, patch: Partial<Part>) { setParts(p => p.map(x => x.id === id ? { ...x, ...patch } : x)); }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <DfrDdBanner activeHref="/derating" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="derating"
            toolLabel="Derating Analysis"
            getCurrentSnapshot={() => ({
              config: { standard, parts },
              results: { passCount, failCount, totalParts: rows.length },
            })}
            onLoad={art => {
              const c = art.config as { standard?: Standard; parts?: Part[] };
              if (c.standard) setStandard(c.standard);
              if (c.parts) setParts(c.parts);
            }}
          />
        </div>

        <div>
          <div className="flex items-center gap-3 mb-1">
            <Battery className="w-6 h-6 text-amber-600" />
            <h1 className="text-3xl font-bold tracking-tight">Derating Analysis</h1>
            <Badge variant="outline" className="font-mono text-xs">Component stress margin</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Verify that every part is operated below its rated stress &amp; temperature per a derating standard (NAVSEA SD-18, GMW3172, or generic).</p>
        </div>

        <div className="rounded-lg border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 p-4">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
              <strong>Worked example — washing-machine inverter board:</strong> An 25 V electrolytic capacitor running at 18 V (72%
              of rated) and a junction temperature of 95 °C against a 105 °C-rated part. NAVSEA SD-18 caps electrolytic voltage
              at 60% and temp at T<sub>max</sub> − 10 °C → both rules <em>fail</em>. The traffic-light table calls it out
              immediately and the recommended part is a 35 V / 125 °C capacitor. Run this for every electrical and mechanical
              part before design freeze.
            </div>
          </div>
        </div>

        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-3">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground font-mono">Derating Standard</Label>
            <Select value={standard} onValueChange={v => setStandard(v as Standard)}>
              <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="naval">NAVSEA SD-18 (mil/aero)</SelectItem>
                <SelectItem value="gmw">GMW3172 (automotive)</SelectItem>
                <SelectItem value="generic">Generic industrial</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4">
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Total Parts</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{rows.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Passing</p>
            <p className="text-2xl font-bold mt-1 tabular-nums text-emerald-600">{passCount}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Violations</p>
            <p className="text-2xl font-bold mt-1 tabular-nums text-rose-600">{failCount}</p>
          </Card>
        </div>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Parts Inventory</h3>
            <Button size="sm" variant="outline" onClick={addPart}><Plus className="w-3.5 h-3.5 mr-1" />Add</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground border-b">
                  <th className="py-2 pr-2">Part</th><th className="py-2 pr-2">Type</th>
                  <th className="py-2 pr-2">Applied</th><th className="py-2 pr-2">Rated</th>
                  <th className="py-2 pr-2">Stress %</th>
                  <th className="py-2 pr-2">T applied</th><th className="py-2 pr-2">T rated</th>
                  <th className="py-2 pr-2">T %</th>
                  <th className="py-2 pr-2">Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b border-border/40">
                    <td className="py-1 pr-2"><Input className="h-7 text-xs" value={r.name} onChange={e => updatePart(r.id, { name: e.target.value })} /></td>
                    <td className="py-1 pr-2">
                      <Select value={r.type} onValueChange={v => updatePart(r.id, { type: v as PartType })}>
                        <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.keys(LIMITS.generic).map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-1 pr-2"><Input className="h-7 w-20 text-xs font-mono" type="number" value={r.applied} onChange={e => updatePart(r.id, { applied: parseFloat(e.target.value) || 0 })} /></td>
                    <td className="py-1 pr-2"><Input className="h-7 w-20 text-xs font-mono" type="number" value={r.rated} onChange={e => updatePart(r.id, { rated: parseFloat(e.target.value) || 0 })} /></td>
                    <td className={`py-1 pr-2 font-mono ${r.stressOk ? "text-emerald-600" : "text-rose-600"}`}>
                      {(r.stressRatio * 100).toFixed(0)}% <span className="text-[10px] text-muted-foreground">/ {(r.lim.stress * 100).toFixed(0)}%</span>
                    </td>
                    <td className="py-1 pr-2"><Input className="h-7 w-16 text-xs font-mono" type="number" value={r.appliedTemp} onChange={e => updatePart(r.id, { appliedTemp: parseFloat(e.target.value) || 0 })} /></td>
                    <td className="py-1 pr-2"><Input className="h-7 w-16 text-xs font-mono" type="number" value={r.ratedTemp} onChange={e => updatePart(r.id, { ratedTemp: parseFloat(e.target.value) || 0 })} /></td>
                    <td className={`py-1 pr-2 font-mono ${r.tempOk ? "text-emerald-600" : "text-rose-600"}`}>
                      {(r.tempRatio * 100).toFixed(0)}% <span className="text-[10px] text-muted-foreground">/ {(r.lim.temp * 100).toFixed(0)}%</span>
                    </td>
                    <td className="py-1 pr-2">
                      {r.ok
                        ? <span className="inline-flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 className="w-3 h-3" />Pass</span>
                        : <span className="inline-flex items-center gap-1 text-xs text-rose-600"><AlertTriangle className="w-3 h-3" />Violates</span>}
                    </td>
                    <td className="py-1 pr-2"><Button size="sm" variant="ghost" onClick={() => removePart(r.id)}><Trash2 className="w-3.5 h-3.5 text-rose-500" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">Limits per <strong>{standard.toUpperCase()}</strong>. Click rows to edit.</p>
        </Card>
      </div>
    </Layout>
  );
}
