import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Legend,
} from "recharts";
import { Thermometer, Calculator, Info, FlaskConical, Zap, Snowflake, Droplets, Activity } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { cn } from "@/lib/utils";
import { VVBanner } from "@/components/dfr-dd-banner";

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "ui-monospace, monospace",
  fontSize: "12px",
};
const AXIS_STYLE = { fontSize: 11, fontFamily: "ui-monospace, monospace", fill: "hsl(var(--muted-foreground))" };

type AltModel = "arrhenius" | "ipl" | "coffin-manson" | "peck" | "eyring";

interface AltResult {
  model: AltModel;
  accelerationFactor: number;
  lifeAtUse: number;
  mtbfAtUse: number | null;
  b10AtUse: number | null;
  reliability1000h: number | null;
  mtbfLower90: number | null;
  mtbfUpper90: number | null;
  xLabel: string;
  curvePoints: Array<{ x: number; af: number; life: number }>;
  testX: number;
  useX: number;
}

const K_BOLTZMANN = 8.617333262145e-5; // eV/K

function fmt(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  if (v >= 1e6) return v.toExponential(2);
  return v.toFixed(digits);
}

function fmtYrs(hrs: number | null): string {
  if (hrs === null || !isFinite(hrs)) return "—";
  if (hrs >= 8760) return `${(hrs / 8760).toFixed(1)} yrs`;
  return `${hrs.toFixed(0)} hrs`;
}

const COMMON_EA = [
  { label: "Motor winding insulation (appliances)", ea: 1.0 },
  { label: "Semiconductor electromigration", ea: 0.5 },
  { label: "Corrosion / humidity-driven", ea: 0.7 },
  { label: "Gate oxide degradation", ea: 0.3 },
  { label: "Polymer / elastomer degradation", ea: 1.2 },
  { label: "Solder joint fatigue (thermal cycling)", ea: 0.12 },
  { label: "Ball bond failure", ea: 1.0 },
];

const IPL_PRESETS = [
  { label: "Vibration – fatigue (n ≈ 3–6)", n: 4 },
  { label: "Voltage – dielectric breakdown (n ≈ 7–12)", n: 9 },
  { label: "Current – electromigration (n ≈ 2–4)", n: 3 },
  { label: "Humidity – corrosion (n ≈ 1–3)", n: 2 },
];

const CM_PRESETS = [
  { label: "Solder joint (SnPb)", q: 1.9 },
  { label: "Solder joint (SnAgCu)", q: 2.5 },
  { label: "Ceramic capacitor", q: 2.5 },
  { label: "Plated through-hole / via", q: 3.0 },
  { label: "Wire bond", q: 5.0 },
];

const PECK_PRESETS = [
  { label: "Aluminum corrosion (Ea≈0.7, n≈2.66)", ea: 0.7,  n: 2.66 },
  { label: "Plastic encap moisture (Ea≈0.9, n≈3.0)", ea: 0.9,  n: 3.0 },
  { label: "Generic surface corrosion (Ea≈0.6, n≈2.5)", ea: 0.6,  n: 2.5 },
];

const EYRING_PRESETS = [
  { label: "Voltage stress (B≈0.05/V)",   ea: 0.7, b: 0.05 },
  { label: "Current density (B≈0.5/A)",   ea: 0.5, b: 0.50 },
  { label: "Mechanical load (B≈0.1/MPa)", ea: 0.6, b: 0.10 },
];

export default function AltPage() {
  const { toast } = useToast();
  const [model, setModel] = useState<AltModel>("arrhenius");

  const [arrh, setArrh] = useState({ activationEnergy: "1.0", testTemp: "85", useTemp: "25", });
  const [ipl,  setIpl]  = useState({ stressExponent: "4", testStress: "10", useStress: "3", });
  const [cm,   setCm]   = useState({ exponent: "1.9", testDeltaT: "100", useDeltaT: "30", });
  const [peck, setPeck] = useState({ activationEnergy: "0.7", humidityExp: "2.66", testRH: "85", useRH: "40", testTemp: "85", useTemp: "30" });
  const [eyring, setEyring] = useState({ activationEnergy: "0.7", coeffB: "0.05", testTemp: "85", useTemp: "25", testStress: "20", useStress: "5" });
  const [common, setCommon] = useState({ testLife: "1000", failureCount: "3", sampleSize: "10" });

  const [result, setResult] = useState<AltResult | null>(null);
  const [loading, setLoading] = useState(false);

  const setA = (k: string, v: string) => setArrh(p => ({ ...p, [k]: v }));
  const setI = (k: string, v: string) => setIpl(p => ({ ...p, [k]: v }));
  const setCM = (k: string, v: string) => setCm(p => ({ ...p, [k]: v }));
  const setP  = (k: string, v: string) => setPeck(p => ({ ...p, [k]: v }));
  const setE  = (k: string, v: string) => setEyring(p => ({ ...p, [k]: v }));
  const setC = (k: string, v: string) => setCommon(p => ({ ...p, [k]: v }));

  const computeClientSide = (): AltResult | null => {
    const testLife = parseFloat(common.testLife);
    const r = parseInt(common.failureCount);
    const n = parseInt(common.sampleSize);
    if (!isFinite(testLife) || testLife <= 0) return null;

    let af = 0, xLabel = "", testX = 0, useX = 0;
    let curvePoints: Array<{ x: number; af: number; life: number }> = [];

    if (model === "coffin-manson") {
      const q = parseFloat(cm.exponent);
      const dT = parseFloat(cm.testDeltaT);
      const dU = parseFloat(cm.useDeltaT);
      if (!isFinite(q) || !isFinite(dT) || !isFinite(dU) || dU <= 0 || dT <= 0) return null;
      af = Math.pow(dT / dU, q);
      xLabel = "ΔT (°C)";
      testX = dT; useX = dU;
      const xMin = Math.max(1, dU * 0.5);
      const xMax = Math.max(dT * 1.5, dU * 4);
      for (let i = 0; i <= 50; i++) {
        const x = xMin + (i * (xMax - xMin)) / 50;
        const a = Math.pow(x / dU, q);
        curvePoints.push({ x, af: a, life: testLife * a });
      }
    } else if (model === "peck") {
      const ea = parseFloat(peck.activationEnergy);
      const np = parseFloat(peck.humidityExp);
      const rhT = parseFloat(peck.testRH);
      const rhU = parseFloat(peck.useRH);
      const tT = parseFloat(peck.testTemp) + 273.15;
      const tU = parseFloat(peck.useTemp) + 273.15;
      if (!isFinite(ea) || !isFinite(np) || !isFinite(rhT) || rhU <= 0 || rhT <= 0 || tU <= 0 || tT <= 0) return null;
      af = Math.pow(rhT / rhU, np) * Math.exp((ea / K_BOLTZMANN) * (1 / tU - 1 / tT));
      xLabel = "Test RH (%)";
      testX = rhT; useX = rhU;
      const xMin = Math.max(5, rhU * 0.5);
      const xMax = 95;
      for (let i = 0; i <= 50; i++) {
        const x = xMin + (i * (xMax - xMin)) / 50;
        const a = Math.pow(x / rhU, np) * Math.exp((ea / K_BOLTZMANN) * (1 / tU - 1 / tT));
        curvePoints.push({ x, af: a, life: testLife * a });
      }
    } else if (model === "eyring") {
      const ea = parseFloat(eyring.activationEnergy);
      const b  = parseFloat(eyring.coeffB);
      const tT = parseFloat(eyring.testTemp) + 273.15;
      const tU = parseFloat(eyring.useTemp) + 273.15;
      const sT = parseFloat(eyring.testStress);
      const sU = parseFloat(eyring.useStress);
      if (!isFinite(ea) || !isFinite(b) || !isFinite(sT) || !isFinite(sU) || tU <= 0 || tT <= 0) return null;
      af = (tU / tT) * Math.exp((ea / K_BOLTZMANN) * (1 / tU - 1 / tT) + b * (sT - sU));
      xLabel = "Test Temperature (°C)";
      testX = tT - 273.15; useX = tU - 273.15;
      const xMin = Math.max(-40, useX - 10);
      const xMax = Math.max(testX * 1.3, useX + 100);
      for (let i = 0; i <= 50; i++) {
        const x = xMin + (i * (xMax - xMin)) / 50;
        const tK = x + 273.15;
        const a = (tU / tK) * Math.exp((ea / K_BOLTZMANN) * (1 / tU - 1 / tK) + b * (sT - sU));
        curvePoints.push({ x, af: a, life: testLife * a });
      }
    } else {
      return null;
    }

    const lifeAtUse = testLife * af;
    const totalUnitHours = n * testLife;
    const mtbfTest = r > 0 ? totalUnitHours / r : null;
    const mtbfAtUse = mtbfTest !== null ? mtbfTest * af : null;
    const b10AtUse = mtbfAtUse !== null ? -Math.log(0.9) * mtbfAtUse : null;
    const reliability1000h = mtbfAtUse !== null && mtbfAtUse > 0 ? Math.exp(-1000 / mtbfAtUse) : null;

    return {
      model, accelerationFactor: af, lifeAtUse,
      mtbfAtUse, b10AtUse, reliability1000h,
      mtbfLower90: null, mtbfUpper90: null,
      xLabel, curvePoints, testX, useX,
    };
  };

  const calculate = async () => {
    setLoading(true);
    try {
      // New models: compute client-side (avoids backend touch)
      if (model === "coffin-manson" || model === "peck" || model === "eyring") {
        const res = computeClientSide();
        if (!res) throw new Error("Invalid inputs — please check temperatures, exponents, and stress levels.");
        setResult(res);
        return;
      }
      const body: any = {
        model,
        testLife: parseFloat(common.testLife),
        failureCount: parseInt(common.failureCount),
        sampleSize: parseInt(common.sampleSize),
      };
      if (model === "arrhenius") {
        body.activationEnergy = parseFloat(arrh.activationEnergy);
        body.testTemp = parseFloat(arrh.testTemp);
        body.useTemp = parseFloat(arrh.useTemp);
      } else {
        body.stressExponent = parseFloat(ipl.stressExponent);
        body.testStress = parseFloat(ipl.testStress);
        body.useStress = parseFloat(ipl.useStress);
      }
      const res = await fetch("/api/calc/alt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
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

  const testX =
    model === "arrhenius"     ? parseFloat(arrh.testTemp) :
    model === "ipl"           ? parseFloat(ipl.testStress) :
    model === "coffin-manson" ? parseFloat(cm.testDeltaT) :
    model === "peck"          ? parseFloat(peck.testRH) :
                                parseFloat(eyring.testTemp);
  const useX =
    model === "arrhenius"     ? parseFloat(arrh.useTemp) :
    model === "ipl"           ? parseFloat(ipl.useStress) :
    model === "coffin-manson" ? parseFloat(cm.useDeltaT) :
    model === "peck"          ? parseFloat(peck.useRH) :
                                parseFloat(eyring.useTemp);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/alt" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="alt"
            toolLabel="ALT"
            getCurrentSnapshot={() => ({
              config: { model, arrh, ipl, cm, peck, eyring, common },
              results: result as unknown as Record<string, unknown> | null,
            })}
            onLoad={art => {
              const c = art.config as { model?: AltModel; arrh?: typeof arrh; ipl?: typeof ipl; cm?: typeof cm; peck?: typeof peck; eyring?: typeof eyring; common?: typeof common };
              if (c.model) setModel(c.model);
              if (c.arrh) setArrh(c.arrh);
              if (c.ipl) setIpl(c.ipl);
              if (c.cm) setCm(c.cm);
              if (c.peck) setPeck(c.peck);
              if (c.eyring) setEyring(c.eyring);
              if (c.common) setCommon(c.common);
              setResult((art.results as unknown as AltResult | null) ?? null);
            }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Thermometer className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Accelerated Life Testing</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §IV.B</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">
              Arrhenius thermal model · Inverse Power Law (vibration / voltage / humidity)
            </p>
          </div>
          <Button onClick={calculate} disabled={loading} size="lg">
            <Calculator className="w-4 h-4 mr-2" />
            {loading ? "Calculating…" : "Calculate"}
          </Button>
        </div>

        {/* Model selector */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {([
            { id: "arrhenius",     label: "Arrhenius",      sub: "Thermal aging",         icon: Thermometer },
            { id: "ipl",           label: "Inverse Power",  sub: "Voltage / vibration",   icon: Zap },
            { id: "coffin-manson", label: "Coffin-Manson",  sub: "Thermal-cycle fatigue", icon: Snowflake },
            { id: "peck",          label: "Peck",           sub: "Humidity + temp",       icon: Droplets },
            { id: "eyring",        label: "Eyring",         sub: "Temp + non-thermal",    icon: Activity },
          ] as const).map(m => {
            const Icon = m.icon;
            return (
              <button key={m.id} onClick={() => { setModel(m.id); setResult(null); }}
                className={cn(
                  "p-3 rounded-lg border text-sm font-semibold transition-all text-left",
                  model === m.id ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border",
                )}>
                <div className="flex items-center gap-2 mb-0.5">
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </div>
                <div className="text-xs opacity-70 font-normal">{m.sub}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* ── Inputs ───────────────────────────────────────────────── */}
          <div className="space-y-4">
            {/* Model-specific inputs */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Info className="w-4 h-4 text-primary" />
                {model === "arrhenius"     ? "Arrhenius Parameters" :
                 model === "ipl"           ? "Inverse Power Law Parameters" :
                 model === "coffin-manson" ? "Coffin-Manson Parameters" :
                 model === "peck"          ? "Peck (Humidity-Temperature) Parameters" :
                                             "Eyring Parameters"}
              </h2>

              {model === "arrhenius" && (
                <div className="space-y-4">
                  <div>
                    <Label>Activation Energy E<sub>a</sub> (eV)</Label>
                    <Input className="mt-1.5 font-mono" value={arrh.activationEnergy}
                      onChange={e => setA("activationEnergy", e.target.value)} placeholder="e.g. 1.0" />
                    <p className="text-xs text-muted-foreground mt-1">Click a preset below to auto-fill.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={arrh.testTemp}
                        onChange={e => setA("testTemp", e.target.value)} placeholder="85" />
                    </div>
                    <div>
                      <Label>Use Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={arrh.useTemp}
                        onChange={e => setA("useTemp", e.target.value)} placeholder="25" />
                    </div>
                  </div>
                </div>
              )}

              {model === "ipl" && (
                <div className="space-y-4">
                  <div>
                    <Label>Power Law Exponent n</Label>
                    <Input className="mt-1.5 font-mono" value={ipl.stressExponent}
                      onChange={e => setI("stressExponent", e.target.value)} placeholder="e.g. 4" />
                    <p className="text-xs text-muted-foreground mt-1">AF = (S_test / S_use)<sup>n</sup>. Click a preset.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test Stress S<sub>test</sub></Label>
                      <Input className="mt-1.5 font-mono" value={ipl.testStress}
                        onChange={e => setI("testStress", e.target.value)} placeholder="e.g. 10" />
                    </div>
                    <div>
                      <Label>Use Stress S<sub>use</sub></Label>
                      <Input className="mt-1.5 font-mono" value={ipl.useStress}
                        onChange={e => setI("useStress", e.target.value)} placeholder="e.g. 3" />
                    </div>
                  </div>
                </div>
              )}

              {model === "coffin-manson" && (
                <div className="space-y-4">
                  <div>
                    <Label>Fatigue Exponent q</Label>
                    <Input className="mt-1.5 font-mono" value={cm.exponent}
                      onChange={e => setCM("exponent", e.target.value)} placeholder="e.g. 1.9 (SnPb solder)" />
                    <p className="text-xs text-muted-foreground mt-1">AF = (ΔT_test / ΔT_use)<sup>q</sup>. Click a preset.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test ΔT (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={cm.testDeltaT}
                        onChange={e => setCM("testDeltaT", e.target.value)} placeholder="100" />
                    </div>
                    <div>
                      <Label>Use ΔT (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={cm.useDeltaT}
                        onChange={e => setCM("useDeltaT", e.target.value)} placeholder="30" />
                    </div>
                  </div>
                </div>
              )}

              {model === "peck" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Activation Energy E<sub>a</sub> (eV)</Label>
                      <Input className="mt-1.5 font-mono" value={peck.activationEnergy}
                        onChange={e => setP("activationEnergy", e.target.value)} placeholder="0.7" />
                    </div>
                    <div>
                      <Label>Humidity Exponent n</Label>
                      <Input className="mt-1.5 font-mono" value={peck.humidityExp}
                        onChange={e => setP("humidityExp", e.target.value)} placeholder="2.66" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-2">AF = (RH_test / RH_use)<sup>n</sup> · exp[(E<sub>a</sub>/k)(1/T_use − 1/T_test)]</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test RH (%)</Label>
                      <Input className="mt-1.5 font-mono" value={peck.testRH} onChange={e => setP("testRH", e.target.value)} placeholder="85" />
                    </div>
                    <div>
                      <Label>Use RH (%)</Label>
                      <Input className="mt-1.5 font-mono" value={peck.useRH} onChange={e => setP("useRH", e.target.value)} placeholder="40" />
                    </div>
                    <div>
                      <Label>Test Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={peck.testTemp} onChange={e => setP("testTemp", e.target.value)} placeholder="85" />
                    </div>
                    <div>
                      <Label>Use Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={peck.useTemp} onChange={e => setP("useTemp", e.target.value)} placeholder="30" />
                    </div>
                  </div>
                </div>
              )}

              {model === "eyring" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Activation Energy E<sub>a</sub> (eV)</Label>
                      <Input className="mt-1.5 font-mono" value={eyring.activationEnergy}
                        onChange={e => setE("activationEnergy", e.target.value)} placeholder="0.7" />
                    </div>
                    <div>
                      <Label>Stress Coefficient B</Label>
                      <Input className="mt-1.5 font-mono" value={eyring.coeffB}
                        onChange={e => setE("coeffB", e.target.value)} placeholder="0.05" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground -mt-2">AF = (T_use/T_test) · exp[(E<sub>a</sub>/k)(1/T_use − 1/T_test) + B(S_test − S_use)]</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Test Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={eyring.testTemp} onChange={e => setE("testTemp", e.target.value)} placeholder="85" />
                    </div>
                    <div>
                      <Label>Use Temperature (°C)</Label>
                      <Input className="mt-1.5 font-mono" value={eyring.useTemp} onChange={e => setE("useTemp", e.target.value)} placeholder="25" />
                    </div>
                    <div>
                      <Label>Test Stress S<sub>test</sub></Label>
                      <Input className="mt-1.5 font-mono" value={eyring.testStress} onChange={e => setE("testStress", e.target.value)} placeholder="20" />
                    </div>
                    <div>
                      <Label>Use Stress S<sub>use</sub></Label>
                      <Input className="mt-1.5 font-mono" value={eyring.useStress} onChange={e => setE("useStress", e.target.value)} placeholder="5" />
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* Common test params */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-primary" /> Test Data
              </h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Duration (hrs)</Label>
                  <Input className="mt-1.5 font-mono" value={common.testLife}
                    onChange={e => setC("testLife", e.target.value)} placeholder="1000" />
                </div>
                <div>
                  <Label>Failures</Label>
                  <Input className="mt-1.5 font-mono" type="number" min={0} value={common.failureCount}
                    onChange={e => setC("failureCount", e.target.value)} placeholder="0" />
                </div>
                <div>
                  <Label>Sample Size</Label>
                  <Input className="mt-1.5 font-mono" type="number" min={1} value={common.sampleSize}
                    onChange={e => setC("sampleSize", e.target.value)} placeholder="10" />
                </div>
              </div>
            </Card>

            {/* Presets */}
            <Card className="p-5 border-border/50">
              <h2 className="font-semibold mb-3 text-sm">
                {model === "arrhenius"     ? "Common Activation Energies (MIL-HDBK-217)" :
                 model === "ipl"           ? "Common IPL Exponents" :
                 model === "coffin-manson" ? "Common Coffin-Manson Exponents" :
                 model === "peck"          ? "Common Peck Coefficients" :
                                             "Common Eyring Coefficients"}
              </h2>
              <div className="space-y-1">
                {(
                  model === "arrhenius"     ? COMMON_EA   :
                  model === "ipl"           ? IPL_PRESETS :
                  model === "coffin-manson" ? CM_PRESETS  :
                  model === "peck"          ? PECK_PRESETS:
                                              EYRING_PRESETS
                ).map((p: any) => (
                  <button key={p.label}
                    onClick={() => {
                      if (model === "arrhenius")     setA("activationEnergy", String(p.ea));
                      else if (model === "ipl")      setI("stressExponent", String(p.n));
                      else if (model === "coffin-manson") setCM("exponent", String(p.q));
                      else if (model === "peck")     { setP("activationEnergy", String(p.ea)); setP("humidityExp", String(p.n)); }
                      else if (model === "eyring")   { setE("activationEnergy", String(p.ea)); setE("coeffB", String(p.b)); }
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/40 transition-colors text-left group">
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{p.label}</span>
                    <span className="font-mono text-sm font-bold text-primary shrink-0 ml-2">
                      {model === "arrhenius"     ? `${p.ea} eV` :
                       model === "ipl"           ? `n = ${p.n}` :
                       model === "coffin-manson" ? `q = ${p.q}` :
                       model === "peck"          ? `Ea ${p.ea} · n ${p.n}` :
                                                   `Ea ${p.ea} · B ${p.b}`}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* ── Results ─────────────────────────────────────────────── */}
          <div className="space-y-4">
            {result ? (
              <>
                {/* Key metrics */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-primary" /> Acceleration Results
                  </h2>
                  <div className="text-center p-5 rounded-xl bg-secondary/30 mb-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
                      Acceleration Factor (AF)
                    </div>
                    <div className="text-5xl font-bold font-mono text-primary">
                      {result.accelerationFactor.toFixed(1)}×
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {model === "arrhenius"     ? `At ${arrh.testTemp}°C vs ${arrh.useTemp}°C field condition` :
                       model === "ipl"           ? `S_test = ${ipl.testStress} vs S_use = ${ipl.useStress}` :
                       model === "coffin-manson" ? `ΔT_test = ${cm.testDeltaT}°C vs ΔT_use = ${cm.useDeltaT}°C` :
                       model === "peck"          ? `${peck.testRH}% RH @ ${peck.testTemp}°C vs ${peck.useRH}% RH @ ${peck.useTemp}°C` :
                                                   `T ${eyring.testTemp}°C, S ${eyring.testStress} vs T ${eyring.useTemp}°C, S ${eyring.useStress}`}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <ResultCard label="Equivalent Field Life"
                      value={fmtYrs(result.lifeAtUse)}
                      sub={`${fmt(result.lifeAtUse, 0)} hours`}
                      accent="emerald" />
                    {result.mtbfAtUse !== null && (
                      <ResultCard label="MTBF at Field"
                        value={fmtYrs(result.mtbfAtUse)}
                        sub={result.mtbfLower90 ? `90% CI: [${fmtYrs(result.mtbfLower90)}, ${result.mtbfUpper90 ? fmtYrs(result.mtbfUpper90) : "∞"}]` : "From observed failures"}
                        accent="blue" />
                    )}
                    {result.b10AtUse !== null && (
                      <ResultCard label="B10 Life (field)"
                        value={fmtYrs(result.b10AtUse)}
                        sub="10% of population fails"
                        accent="amber" />
                    )}
                    {result.reliability1000h !== null && (
                      <ResultCard label="R(1,000 h) field"
                        value={`${((result.reliability1000h ?? 0) * 100).toFixed(2)}%`}
                        sub="Reliability at 1,000 hours"
                        accent={result.reliability1000h >= 0.9 ? "emerald" : "red"} />
                    )}
                  </div>
                </Card>

                {/* AF Curve Chart */}
                <Card className="p-5 border-border/50">
                  <h2 className="font-semibold mb-4">
                    AF vs {result.xLabel} Curve
                  </h2>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={result.curvePoints} margin={{ top: 4, right: 16, bottom: 24, left: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="x" tick={AXIS_STYLE}
                        label={{ value: result.xLabel, position: "insideBottom", offset: -12, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace, monospace" }} />
                      <YAxis tick={AXIS_STYLE}
                        label={{ value: "AF (×)", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "hsl(var(--muted-foreground))", fontFamily: "ui-monospace, monospace" }} />
                      <RechartsTooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(v: any, name: string) => [
                          name === "af" ? `${Number(v).toFixed(2)}×` : fmtYrs(Number(v)),
                          name === "af" ? "AF" : "Life",
                        ]}
                        labelFormatter={(l: any) => `${result.xLabel.split(" ")[0]}: ${l}`} />
                      <ReferenceLine x={result.testX} stroke="#ef4444" strokeDasharray="5 3"
                        label={{ value: "Test", position: "top", fontSize: 10, fill: "#ef4444", fontFamily: "ui-monospace,monospace" }} />
                      <ReferenceLine x={result.useX} stroke="#22c55e" strokeDasharray="5 3"
                        label={{ value: "Use", position: "top", fontSize: 10, fill: "#22c55e", fontFamily: "ui-monospace,monospace" }} />
                      <Line type="monotone" dataKey="af" stroke="hsl(207,90%,50%)" strokeWidth={2.5}
                        dot={false} activeDot={{ r: 4 }} name="af" />
                    </LineChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-muted-foreground font-mono mt-2 text-center">
                    Red = test condition · Green = field use condition
                  </p>
                </Card>

                {/* Confidence interval note */}
                {result.mtbfLower90 && (
                  <Card className="p-4 border-border/50 bg-secondary/10">
                    <p className="text-xs text-muted-foreground font-mono leading-relaxed">
                      <strong className="text-foreground">90% Confidence Interval (Chi-squared, exponential):</strong>{" "}
                      MTBF ∈ [{fmtYrs(result.mtbfLower90)}, {result.mtbfUpper90 ? fmtYrs(result.mtbfUpper90) : "∞"}].
                      Based on {common.failureCount} failures in {common.sampleSize} units × {common.testLife} hrs.
                    </p>
                  </Card>
                )}
              </>
            ) : (
              <Card className="p-10 border-dashed border-border/50 flex flex-col items-center justify-center text-center gap-3 min-h-[480px]">
                <Thermometer className="w-12 h-12 text-muted-foreground/30" />
                <p className="text-muted-foreground font-mono text-sm max-w-xs">
                  Select a model, enter parameters, and click Calculate to see the acceleration factor, field life estimate, and AF curve.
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
      <div className={cn("text-lg font-bold font-mono", colors[accent] ?? "text-foreground")}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{sub}</div>
    </div>
  );
}
