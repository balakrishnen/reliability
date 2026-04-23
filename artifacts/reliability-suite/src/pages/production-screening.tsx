import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { ProductionScreeningBanner } from "@/components/dfr-dd-banner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Thermometer, Zap, Wind, CheckCircle2, AlertTriangle,
  Check, ArrowRight, Gauge, Shield, Package, TrendingUp,
  BarChart3, Clock, ChevronDown, ChevronUp,
} from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";

// ─── Types ────────────────────────────────────────────────────────────────────

type HaltStatus  = "done" | "not-done";
type Equipment   = "thermal" | "vibration";
type DefectFocus = "component" | "workmanship" | "both";

interface ScreenState {
  haltStatus:  HaltStatus | "";
  equipment:   Equipment[];
  defectFocus: DefectFocus | "";
  unitsPerWeek: string;
  hoursPerUnit: string;
  // HALT limits (if done)
  haltOll:  string;
  haltOul:  string;
  haltVib:  string;
}

interface ScreenRecipe {
  id:          string;
  rank:        "primary" | "alternative";
  method:      string;
  title:       string;
  subtitle:    string;
  rationale:   string;
  color:       string;
  headerColor: string;
  badgeColor:  string;
  icon:        React.ElementType;
  coverage:    number;             // % defects caught
  timePerUnit: string;
  profile:     { label: string; value: string; note?: string }[];
  criteria:    string[];
  toolLink?:   { label: string; href: string };
}

// ─── Recipe builders ──────────────────────────────────────────────────────────

function hassRecipe(oll: number, oul: number, vibLimit: number, defect: DefectFocus): ScreenRecipe {
  const screenLow  = Math.round(oll * 0.5);
  const screenHigh = Math.round(oul * 0.5);
  const screenVib  = Math.round(vibLimit * 0.5 * 10) / 10;
  const range      = screenHigh - screenLow;
  const cycleMin   = Math.round((range / 30) + 10);  // ~30°C/min + 10 min dwell each end

  return {
    id: "hass", rank: "primary",
    method: "HASS",
    title: "HASS — Highly Accelerated Stress Screening",
    subtitle: `${screenLow} °C to ${screenHigh} °C + ${screenVib} G rms  ·  per unit off the line`,
    rationale: `HASS uses the operating limits from your HALT results to set screen levels. The standard practice is 50% of each HALT operating limit: ${screenLow} °C (50% of ${oll} °C OLL) to ${screenHigh} °C (50% of ${oul} °C OUL), at ${screenVib} G rms (50% of ${vibLimit} G rms operating limit). Applied to every unit, HASS precipitates latent ${defect === "workmanship" ? "workmanship" : defect === "component" ? "component" : "component and workmanship"} defects before they ship.`,
    color: "border-amber-300 bg-amber-50 dark:bg-amber-950/30",
    headerColor: "bg-amber-500",
    badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
    icon: Zap,
    coverage: 90,
    timePerUnit: `${Math.round(cycleMin * 4 / 60 * 10) / 10} hrs (4 cycles)`,
    profile: [
      { label: "Temperature low",      value: `${screenLow} °C`, note: `50% of HALT OLL (${oll} °C)` },
      { label: "Temperature high",     value: `${screenHigh} °C`, note: `50% of HALT OUL (${oul} °C)` },
      { label: "Ramp rate",            value: "20 – 40 °C/min",  note: "Thermal shock precipitates solder fatigue" },
      { label: "Dwell at each extreme",value: "5 – 10 min" },
      { label: "Vibration (G rms)",    value: `${screenVib} G rms broadband random`, note: `50% of HALT operating limit (${vibLimit} G rms)` },
      { label: "Cycles per unit",      value: "4 cycles minimum" },
      { label: "Estimated time/unit",  value: `≈ ${Math.round(cycleMin * 4 / 60 * 10) / 10} hrs` },
      { label: "Screen applied to",    value: "100% of production units" },
    ],
    criteria: [
      "Power on DUT and confirm full functional operation before screen begins.",
      "Apply thermal cycling simultaneously with broadband random vibration.",
      "Monitor functional status continuously — log any failure with exact time and symptom.",
      "Any functional failure = screen reject. Investigate root cause before returning to line.",
      "After 4 complete cycles with no failure, unit passes and ships.",
      "Track weekly defect count per 1000 units (DPU) to monitor process health.",
      "Review screen levels quarterly — adjust if DPU trends up or down significantly.",
    ],
    toolLink: { label: "HALT Tool (set screen origin)", href: "/halt" },
  };
}

function essRecipe(hasVibration: boolean, defect: DefectFocus, hoursPerUnit: number): ScreenRecipe {
  const cycles = hasVibration ? 10 : 15;
  const estHrs = hasVibration
    ? Math.max(hoursPerUnit, Math.round(cycles * 1.5))
    : Math.max(hoursPerUnit, Math.round(cycles * 2));

  return {
    id: "ess", rank: "primary",
    method: "ESS",
    title: "ESS — Environmental Stress Screening",
    subtitle: hasVibration
      ? `-40 °C to +70 °C cycling + 6 G rms random vibration  ·  ${cycles} cycles/unit`
      : `-40 °C to +70 °C thermal cycling  ·  ${cycles} cycles/unit`,
    rationale: `ESS applies controlled thermal cycling${hasVibration ? " with simultaneous random vibration" : ""} to every unit using a standardized profile (based on MIL-HDBK-2164). This precipitates ${defect === "workmanship" ? "workmanship defects — solder joints, connectors, and assembly errors" : defect === "component" ? "latent component defects — parts with process anomalies that would fail early in the field" : "both workmanship and component latent defects"} without requiring prior HALT data.`,
    color: "border-teal-300 bg-teal-50 dark:bg-teal-950/30",
    headerColor: "bg-teal-600",
    badgeColor: "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300",
    icon: Thermometer,
    coverage: hasVibration ? 72 : 55,
    timePerUnit: `≈ ${estHrs} hrs`,
    profile: [
      { label: "Temperature low",       value: "−40 °C",  note: "Standard ESS lower limit (MIL-HDBK-2164)" },
      { label: "Temperature high",      value: "+70 °C",  note: "Standard ESS upper limit — adjust to product spec" },
      { label: "Ramp rate",             value: "5 °C/min minimum", note: "Faster rates improve defect precipitation" },
      { label: "Dwell at each extreme", value: "10 min minimum" },
      { label: "Vibration",             value: hasVibration ? "6 G rms broadband random, 20 min/cycle" : "Not applied — add shaker to improve coverage by ~17 pp" },
      { label: "Cycles per unit",       value: `${cycles} cycles` },
      { label: "Estimated time/unit",   value: `≈ ${estHrs} hrs` },
      { label: "Screen applied to",     value: "100% of production units" },
    ],
    criteria: [
      "Confirm full functional test passes before loading chamber.",
      `Run ${cycles} thermal cycles from −40 °C to +70 °C${hasVibration ? " with 6 G rms vibration applied simultaneously" : ""}.`,
      "Monitor functionality at each temperature extreme — log any anomaly.",
      "Any failure = reject. Perform root cause analysis before rework and retest.",
      "After completing all cycles with zero failures, unit passes screen.",
      "Track DPU (defects per unit) weekly. Target < 0.5% to confirm process control.",
    ],
    toolLink: { label: "Life Data Analysis (track screen yield)", href: "/life-data" },
  };
}

function burnInRecipe(defect: DefectFocus, hoursPerUnit: number): ScreenRecipe {
  const temp    = 65;
  const hours   = Math.max(hoursPerUnit, 48);
  return {
    id: "burn-in", rank: "primary",
    method: "Burn-in",
    title: "Burn-in — Elevated Temperature Soak",
    subtitle: `${temp} °C for ${hours} hrs  ·  100% of units`,
    rationale: `Burn-in applies elevated temperature (${temp} °C) for a fixed duration to precipitate early component failures that would otherwise appear as infant mortality in the field. It is the simplest and lowest-cost screening method. Defect coverage is lower than ESS or HASS, but it meaningfully reduces the infant mortality rate — particularly for ${defect === "component" ? "latent component defects" : "electrical assembly defects"}.`,
    color: "border-sky-300 bg-sky-50 dark:bg-sky-950/30",
    headerColor: "bg-sky-600",
    badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300",
    icon: Thermometer,
    coverage: 38,
    timePerUnit: `${hours} hrs`,
    profile: [
      { label: "Temperature",          value: `${temp} °C`, note: "Within product rated spec — not an overstress screen" },
      { label: "Duration",             value: `${hours} hrs` },
      { label: "Electrical load",      value: "100% rated load throughout", note: "Powered burn-in is significantly more effective than unpowered" },
      { label: "Vibration",            value: "Not applied" },
      { label: "Functional test",      value: "Full functional test at end of soak" },
      { label: "Screen applied to",    value: "100% of production units" },
    ],
    criteria: [
      "Load units into oven/chamber at full rated electrical load.",
      `Soak at ${temp} °C for ${hours} hours continuously.`,
      "Do not power cycle during burn-in — continuous stress is more effective.",
      "Run full functional test immediately after soak, while unit is still warm.",
      "Any functional failure = reject. Inspect and root-cause before rework.",
      "Track fail rate weekly — target < 1% infant mortality at 48 hrs field use.",
      "Consider upgrading to ESS when production volume justifies the chamber investment.",
    ],
  };
}

// ─── Recipe selector ──────────────────────────────────────────────────────────

function selectRecipes(s: ScreenState): ScreenRecipe[] {
  if (!s.haltStatus || !s.defectFocus || s.equipment.length === 0) return [];

  const hasVib    = s.equipment.includes("vibration");
  const hasThermal = s.equipment.includes("thermal");
  const haltDone  = s.haltStatus === "done";
  const defect    = s.defectFocus as DefectFocus;
  const hrs       = Math.max(1, parseFloat(s.hoursPerUnit) || 8);

  if (haltDone && hasVib && hasThermal) {
    const oll = parseFloat(s.haltOll) || -40;
    const oul = parseFloat(s.haltOul) || 85;
    const vib = parseFloat(s.haltVib) || 20;
    const primary = hassRecipe(oll, oul, vib, defect);
    const alt     = essRecipe(hasVib, defect, hrs);
    alt.rank      = "alternative";
    alt.subtitle  = `Alternative if HASS chamber is unavailable  ·  ${alt.subtitle}`;
    return [primary, alt];
  }

  if (hasThermal) {
    const primary = essRecipe(hasVib, defect, hrs);
    const alt     = burnInRecipe(defect, hrs);
    alt.rank      = "alternative";
    alt.subtitle  = `Fallback without chamber  ·  ${alt.subtitle}`;
    return [primary, alt];
  }

  return [burnInRecipe(defect, hrs)];
}

// ─── UI components ────────────────────────────────────────────────────────────

function RadioCard<T extends string>({
  value, selected, onSelect, icon: Icon, label, description,
}: {
  value: T; selected: boolean; onSelect: (v: T) => void;
  icon?: React.ElementType; label: string; description?: string;
}) {
  return (
    <button
      onClick={() => onSelect(value)}
      aria-pressed={selected}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150",
        selected ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/50"
      )}
    >
      <div className="flex items-start gap-3">
        {Icon && <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />}
        <div className="flex-1">
          <p className={cn("text-sm font-medium", selected ? "text-primary" : "text-foreground")}>{label}</p>
          {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
        </div>
        {selected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
      </div>
    </button>
  );
}

function CheckCard({
  selected, onToggle, icon: Icon, label, description,
}: {
  selected: boolean; onToggle: () => void;
  icon?: React.ElementType; label: string; description?: string;
}) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150",
        selected ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/50"
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          "w-4 h-4 rounded border-2 shrink-0 mt-0.5 flex items-center justify-center",
          selected ? "bg-primary border-primary" : "border-muted-foreground"
        )}>
          {selected && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
        </div>
        {Icon && <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />}
        <div className="flex-1">
          <p className={cn("text-sm font-medium", selected ? "text-primary" : "text-foreground")}>{label}</p>
          {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
        </div>
      </div>
    </button>
  );
}

function StepSection({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-3 bg-muted/40 border-b border-border flex items-center gap-3">
        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">{num}</span>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      </div>
      <div className="p-5 space-y-3">{children}</div>
    </div>
  );
}

// Coverage bar
function CoverageBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-sky-500" : "bg-amber-400";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Estimated defect coverage</span>
        <span className="font-bold text-foreground">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[10px] text-muted-foreground italic">
        {pct >= 80
          ? "Industry-leading coverage — most latent defects are caught before shipment."
          : pct >= 60
          ? "Good coverage — significantly reduces infant mortality in the field."
          : "Baseline coverage — reduces infant mortality but will not catch all latent defects."}
      </p>
    </div>
  );
}

// Recipe card (collapsible)
function RecipeCard({ recipe }: { recipe: ScreenRecipe }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={cn("rounded-xl border-2 overflow-hidden", recipe.color)}>
      <button
        className={cn("w-full px-5 py-4 text-white text-left flex items-start gap-3", recipe.headerColor)}
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <recipe.icon className="w-4 h-4 opacity-90" />
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", recipe.badgeColor)}>
              {recipe.rank === "primary" ? "Recommended" : "Alternative"}
            </span>
          </div>
          <h3 className="text-base font-bold">{recipe.title}</h3>
          <p className="text-xs opacity-85 mt-0.5">{recipe.subtitle}</p>
        </div>
        <div className="shrink-0 mt-1 opacity-70">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {open && (
        <div className="p-5 space-y-5">
          {/* Rationale */}
          <p className="text-sm text-foreground leading-relaxed">{recipe.rationale}</p>

          {/* Coverage */}
          <CoverageBar pct={recipe.coverage} />

          {/* Profile */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Screen profile</h4>
            <div className="space-y-2">
              {recipe.profile.map((p, i) => (
                <div key={i} className="flex flex-col gap-0.5 border-b border-border/50 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-xs text-muted-foreground">{p.label}</span>
                    <span className="text-sm font-semibold text-foreground text-right">{p.value}</span>
                  </div>
                  {p.note && <p className="text-xs text-muted-foreground italic">{p.note}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Criteria */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Screen procedure</h4>
            <ol className="space-y-1.5">
              {recipe.criteria.map((s, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className="w-5 h-5 rounded-full bg-foreground/10 text-foreground text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                  <span className="text-foreground leading-relaxed">{s}</span>
                </li>
              ))}
            </ol>
          </div>

          {recipe.toolLink && (
            <div className="pt-1 border-t border-border">
              <Link href={recipe.toolLink.href}>
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowRight className="w-3.5 h-3.5" />
                  Open {recipe.toolLink.label}
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductionScreening() {
  const [state, setState] = useState<ScreenState>({
    haltStatus: "", equipment: [], defectFocus: "",
    unitsPerWeek: "100", hoursPerUnit: "8",
    haltOll: "-40", haltOul: "85", haltVib: "20",
  });

  const set = <K extends keyof ScreenState>(key: K, val: ScreenState[K]) =>
    setState(prev => ({ ...prev, [key]: val }));

  const toggleEquip = (e: Equipment) =>
    setState(prev => ({
      ...prev,
      equipment: prev.equipment.includes(e) ? prev.equipment.filter(x => x !== e) : [...prev.equipment, e],
    }));

  const haltDone   = state.haltStatus === "done";
  const canGenerate = !!(state.haltStatus && state.defectFocus && state.equipment.length > 0);
  const recipes     = useMemo(() => selectRecipes(state), [state]);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-2xl mx-auto">
        <ProductionScreeningBanner activeHref="/production-screening" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="production-screening"
            toolLabel="Production Screening"
            getCurrentSnapshot={() => ({
              config: { state },
              results: null,
            })}
            onLoad={art => {
              const c = art.config as { state?: ScreenState };
              if (c.state) setState(c.state);
            }}
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-6 h-6 text-sky-600" />
            Production Screening Planner
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            Design a HASS · ESS · Burn-in screen recipe for every unit off the line
          </p>
        </div>

        {/* Step 1: HALT status */}
        <StepSection num={1} title="Did you complete HALT testing on this product?">
          <RadioCard value="done" selected={state.haltStatus === "done"} onSelect={v => set("haltStatus", v)}
            icon={Zap} label="Yes — HALT is complete, I have operating limits"
            description="You ran HALT and know the Lower/Upper Operating Limits and vibration limits." />
          <RadioCard value="not-done" selected={state.haltStatus === "not-done"} onSelect={v => set("haltStatus", v)}
            icon={AlertTriangle} label="No — HALT was not done"
            description="You'll get an ESS or Burn-in recipe using standard industry profiles instead." />

          {haltDone && (
            <div className="pt-3 border-t border-border space-y-3 mt-1">
              <p className="text-xs text-muted-foreground">Enter your HALT operating limits to calculate HASS screen levels (50% of each limit).</p>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">OLL (°C)</Label>
                  <Input type="number" value={state.haltOll} onChange={e => set("haltOll", e.target.value)} placeholder="-40" />
                  <p className="text-[10px] text-muted-foreground">Lower operating limit</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">OUL (°C)</Label>
                  <Input type="number" value={state.haltOul} onChange={e => set("haltOul", e.target.value)} placeholder="85" />
                  <p className="text-[10px] text-muted-foreground">Upper operating limit</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Vib limit (G rms)</Label>
                  <Input type="number" value={state.haltVib} onChange={e => set("haltVib", e.target.value)} placeholder="20" />
                  <p className="text-[10px] text-muted-foreground">Vibration operating limit</p>
                </div>
              </div>
            </div>
          )}
        </StepSection>

        {/* Step 2: Equipment */}
        <StepSection num={2} title="What screening equipment do you have? (select all that apply)">
          <CheckCard selected={state.equipment.includes("thermal")} onToggle={() => toggleEquip("thermal")}
            icon={Thermometer} label="Thermal cycling chamber"
            description="Can ramp temperature rapidly — minimum 5 °C/min, ideally 20+ °C/min." />
          <CheckCard selected={state.equipment.includes("vibration")} onToggle={() => toggleEquip("vibration")}
            icon={Wind} label="Vibration table / random shaker"
            description="6-axis or Z-axis broadband random vibration, 2–200 Hz spectrum." />
          <div className="rounded-lg border border-border/50 bg-muted/20 px-4 py-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <span className="font-medium text-foreground">Don't have this equipment?</span>{" "}
              Select only what you have — the planner will recommend the best screen for your setup and show what you gain by adding equipment. Many contract manufacturers offer ESS/HASS services.
            </p>
          </div>
        </StepSection>

        {/* Step 3: Defect focus */}
        <StepSection num={3} title="What type of defects are you most concerned about?">
          <RadioCard value="component" selected={state.defectFocus === "component"} onSelect={v => set("defectFocus", v)}
            icon={Package} label="Latent component defects"
            description="Parts that pass incoming inspection but fail early in the field — dielectric weakness, bad bonds, marginal semiconductors." />
          <RadioCard value="workmanship" selected={state.defectFocus === "workmanship"} onSelect={v => set("defectFocus", v)}
            icon={BarChart3} label="Workmanship & assembly defects"
            description="Solder joint voids, cold joints, marginal connectors, PCB delamination — caused by assembly process variation." />
          <RadioCard value="both" selected={state.defectFocus === "both"} onSelect={v => set("defectFocus", v)}
            icon={Shield} label="Both — maximum defect coverage"
            description="Catch everything: component latent defects and workmanship defects before any unit ships." />
        </StepSection>

        {/* Step 4: Production numbers */}
        <StepSection num={4} title="Production volume & time budget">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Units per week</Label>
              <Input type="number" value={state.unitsPerWeek} onChange={e => set("unitsPerWeek", e.target.value)} placeholder="100" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Max test time per unit (hrs)</Label>
              <Input type="number" value={state.hoursPerUnit} onChange={e => set("hoursPerUnit", e.target.value)} placeholder="8" />
              <p className="text-xs text-muted-foreground">Budget per unit including load/unload.</p>
            </div>
          </div>
        </StepSection>

        {/* ── Output ──────────────────────────────────────────────────────── */}
        {canGenerate && recipes.length > 0 ? (
          <div className="space-y-4">
            {/* Coverage comparison strip when there are 2 methods */}
            {recipes.length > 1 && (
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Coverage comparison</p>
                {recipes.map(r => (
                  <div key={r.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-foreground">{r.method}</span>
                      <span className="text-muted-foreground">{r.coverage}% · {r.timePerUnit}/unit</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", r.coverage >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-sky-500" : "bg-amber-400")}
                        style={{ width: `${r.coverage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {recipes.map(r => <RecipeCard key={r.id} recipe={r} />)}

            {/* Upgrade prompt — only show if not HASS */}
            {!recipes.find(r => r.id === "hass") && (
              <div className="rounded-xl border border-dashed border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/20 px-5 py-4 space-y-1">
                <p className="text-sm font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> Want 90% defect coverage?
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Run HALT on your design, then use those limits to set HASS screen levels. HASS consistently achieves 85–95% defect coverage — the industry gold standard for production screening.
                </p>
                <Link href="/halt">
                  <Button variant="outline" size="sm" className="mt-2 gap-1.5 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/30">
                    <ArrowRight className="w-3.5 h-3.5" /> Open HALT Tool
                  </Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="border border-dashed border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
            Complete steps 1–3 above to generate your screening recipe.
          </div>
        )}
      </div>
    </Layout>
  );
}
