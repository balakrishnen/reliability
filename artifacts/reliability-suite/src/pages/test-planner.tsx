import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { VVBanner } from "@/components/dfr-dd-banner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import {
  Thermometer, Zap, Activity, FlaskConical, Layers, CheckCircle2,
  AlertTriangle, ArrowRight, Target, Wind, Cpu, RotateCcw,
  LineChart, TrendingUp, Check, ChevronDown, ChevronUp,
} from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase      = "early-design" | "detail-design" | "prototype" | "production";
type Goal       = "find-failures" | "quantify-life" | "demonstrate-compliance";
type StressType = "thermal" | "vibration" | "voltage" | "humidity" | "cycles";
type StepPhase  = "Discovery" | "Quantification" | "Analysis" | "Compliance";

interface WizardState {
  phases:          Phase[];
  goal:            Goal  | "";
  mtbfTarget:      string;
  confidenceLevel: number;
  stresses:        StressType[];
  useTemp:         string;
  maxTestTemp:     string;
  sampleCount:     string;
  durationWeeks:   string;
}

interface ProgramStep {
  id:          string;
  stepPhase:   StepPhase;
  method:      string;
  title:       string;
  subtitle:    string;
  rationale:   string;
  color:       string;
  headerColor: string;
  badgeColor:  string;
  icon:        React.ElementType;
  parameters:  { label: string; value: string; note?: string }[];
  protocol:    string[];
  toolLink?:   { label: string; href: string };
}

// ─── Phase → goal constraints ─────────────────────────────────────────────────

type GoalAvailability = { available: true } | { available: false; reason: string };

const PHASE_GOAL_BLOCKS: Record<Phase, Partial<Record<Goal, string>>> = {
  "early-design": {
    "quantify-life":          "No stable hardware yet — quantification requires a physical prototype.",
    "demonstrate-compliance": "Compliance testing requires stable hardware and a frozen design.",
  },
  "detail-design": {
    "demonstrate-compliance": "Too early for a compliance test — the design isn't frozen yet.",
  },
  "prototype":  {},
  "production": {},
};

function goalAvailability(phases: Phase[], goal: Goal): GoalAvailability {
  if (phases.length === 0) return { available: true };
  // Available if ANY selected phase allows it
  const anyAllows = phases.some(p => !PHASE_GOAL_BLOCKS[p]?.[goal]);
  if (anyAllows) return { available: true };
  // All phases block it — collect unique reasons
  const reasons = [...new Set(phases.map(p => PHASE_GOAL_BLOCKS[p]?.[goal]).filter(Boolean))];
  return { available: false, reason: reasons.join(" ") };
}

// ─── Step builders ────────────────────────────────────────────────────────────

function haltStep(selectedLabels: string): ProgramStep {
  return {
    id: "halt", stepPhase: "Discovery",
    method: "HALT", title: "HALT — Highly Accelerated Life Testing",
    subtitle: "Step-stress to operating & destruct limits",
    rationale: `HALT exposes unknown design weaknesses before any hardware is committed to DVT. Every failure found here costs orders of magnitude less to fix than one found in validation or in the field. All selected stresses (${selectedLabels}) are represented in the HALT protocol.`,
    color: "border-amber-300 bg-amber-50 dark:bg-amber-950/30",
    headerColor: "bg-amber-500", badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
    icon: Zap,
    parameters: [
      { label: "Thermal step start",    value: "−30 °C (or lowest achievable)" },
      { label: "Thermal step end",      value: "+85 °C minimum", note: "10 °C increments, 10 min dwell each" },
      { label: "Vibration step start",  value: "5 G rms" },
      { label: "Vibration step end",    value: "40+ G rms", note: "5 G increments, 10 min dwell each" },
      { label: "Combined stress phase", value: "Thermal + vibration simultaneously" },
      { label: "Failure criterion",     value: "Any functional loss or out-of-spec reading" },
    ],
    protocol: [
      "Power up DUT and confirm full functionality at ambient.",
      "Step temperature down to Lower Operating Limit (LOL) — log first failure.",
      "Step temperature up to Upper Operating Limit (UOL) — log first failure.",
      "Step vibration to destruct limit — log each failure with stress level and symptom.",
      "Run combined thermal + vibration to combined destruct limits.",
      "Document: stress level, symptom, root cause, photograph.",
      "Implement corrective actions and repeat until no new failure modes appear.",
    ],
    toolLink: { label: "HALT Protocol Planner", href: "/halt" },
  };
}

function meostStep(stresses: StressType[], useTempNum: number, samples: number, weeks: number): ProgramStep {
  const has = (t: StressType) => stresses.includes(t);
  const labels = stresses.map(s => ({ thermal:"Thermal", vibration:"Vibration", voltage:"Voltage", humidity:"Humidity", cycles:"Cycles" }[s])).join(", ");
  return {
    id: "meost", stepPhase: "Quantification",
    method: "MEOST", title: "MEOST — Multi-Environment Overstress Testing",
    subtitle: `Stresses applied simultaneously: ${labels}`,
    rationale: `Multiple stresses (${labels}) are present. MEOST applies all of them simultaneously — revealing failures from stress interactions that single-stress tests miss entirely. It is significantly faster than running each stress independently.`,
    color: "border-teal-300 bg-teal-50 dark:bg-teal-950/30",
    headerColor: "bg-teal-600", badgeColor: "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300",
    icon: Layers,
    parameters: [
      { label: "Temperature range",  value: `${useTempNum - 40} °C to ${useTempNum + 50} °C`, note: "Beyond rated limits" },
      { label: "Vibration",          value: has("vibration") ? "8 – 15 G rms (simultaneous)" : "Not selected" },
      { label: "Humidity",           value: has("humidity")  ? "85 – 95 % RH during dwells"  : "Not selected" },
      { label: "Voltage cycling",    value: has("voltage")   ? "±15 % of rated voltage"       : "Not selected" },
      { label: "Sample size",        value: `${Math.max(3, Math.round(samples * 0.6))} units minimum` },
      { label: "Duration",           value: `${Math.max(2, Math.round(weeks * 0.4))} weeks`, note: "vs. months for sequential testing" },
    ],
    protocol: [
      "Define the multi-stress profile: temperature range, G-level, humidity, and voltage swing.",
      "Apply power cycling simultaneously with all environmental stresses.",
      "Run thermal cycling with all remaining stresses overlaid throughout.",
      "Monitor for intermittent failures using automated functional testing.",
      "Investigate every failure immediately — root cause before continuing.",
      "Iterate until no new failure modes appear across multiple complete cycles.",
    ],
    toolLink: { label: "MEOST Protocol Planner", href: "/meost" },
  };
}

function altArrheniusStep(useTempNum: number, testTempNum: number, samples: number, weeks: number, cl: number): ProgramStep {
  const Ea = 0.7, k = 8.617e-5;
  const AF = Math.exp((Ea / k) * (1 / (useTempNum + 273.15) - 1 / (testTempNum + 273.15)));
  const simHrs = Math.round(weeks * 168 * AF);
  const minSamp = Math.max(3, Math.ceil(samples / 3));
  return {
    id: "alt-arrhenius", stepPhase: "Quantification",
    method: "ALT-Arrhenius", title: "ALT — Arrhenius Thermal Acceleration",
    subtitle: `AF ≈ ${Math.round(AF)}× at ${testTempNum} °C  →  simulates ${simHrs.toLocaleString()} field hours`,
    rationale: `Running at ${testTempNum} °C instead of ${useTempNum} °C accelerates thermal failure mechanisms by ${Math.round(AF)}× (Ea = 0.7 eV). Your ${weeks}-week test simulates ${simHrs.toLocaleString()} field hours — revealing Weibull failure distributions that direct observation at use conditions would require years to collect.`,
    color: "border-sky-300 bg-sky-50 dark:bg-sky-950/30",
    headerColor: "bg-sky-600", badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300",
    icon: Thermometer,
    parameters: [
      { label: "Use temperature",      value: `${useTempNum} °C` },
      { label: "Test temperature",     value: `${testTempNum} °C`, note: "Confirm no new failure mode introduced" },
      { label: "Acceleration factor",  value: `${Math.round(AF)}×`, note: "Ea = 0.7 eV — adjust for your failure mechanism" },
      { label: "Simulated field life", value: `${simHrs.toLocaleString()} hrs per ${weeks}-week test` },
      { label: "Minimum samples",      value: `${minSamp} units` },
      { label: "Confidence level",     value: `${cl}%` },
    ],
    protocol: [
      `Place ${minSamp} units in a thermal chamber at ${testTempNum} °C.`,
      "Apply rated electrical load (or representative duty cycle) throughout.",
      "Inspect every 168 hrs — log exact time-to-failure, symptom, and failure mode.",
      "Feed failure times into Life Data Analysis (next step) to fit a Weibull distribution.",
      "Apply Arrhenius model to project B10 life and MTBF at use temperature.",
      "If margin < 2× vs. target, investigate design improvement and retest.",
    ],
    toolLink: { label: "ALT Calculator", href: "/alt" },
  };
}

function altIplStep(stresses: StressType[], samples: number): ProgramStep {
  const isVib = stresses.includes("vibration");
  const n = isVib ? 4 : 9;
  const useS = isVib ? 3 : 12, testS = isVib ? 10 : 20;
  const unit = isVib ? "G rms" : "V";
  const AF = Math.pow(testS / useS, n);
  return {
    id: "alt-ipl", stepPhase: "Quantification",
    method: "ALT-IPL", title: "ALT — Inverse Power Law Acceleration",
    subtitle: `Stress: ${isVib ? "Vibration" : "Voltage"} | n ≈ ${n} | AF ≈ ${Math.round(AF)}×`,
    rationale: `${isVib ? "Vibration" : "Voltage"} stress follows the Inverse Power Law: AF = (S_test / S_use)^n. With n ≈ ${n}, testing at ${testS} ${unit} vs. use conditions of ${useS} ${unit} gives AF ≈ ${Math.round(AF)}×. Two stress levels are required to calibrate n for your specific design.`,
    color: "border-sky-300 bg-sky-50 dark:bg-sky-950/30",
    headerColor: "bg-sky-600", badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300",
    icon: isVib ? Wind : Cpu,
    parameters: [
      { label: "Stress type",         value: isVib ? "Vibration (G rms)" : "Voltage (V)" },
      { label: "Use stress level",    value: `${useS} ${unit}` },
      { label: "Test stress level",   value: `${testS} ${unit}`, note: "Must stay below HALT destruct limit" },
      { label: "Stress exponent (n)", value: `${n}`, note: "Calibrate using two stress levels" },
      { label: "Acceleration factor", value: `≈ ${Math.round(AF)}×` },
      { label: "Min. samples",        value: `3 per stress level, 2+ levels (≥ ${2 * 3} total)` },
    ],
    protocol: [
      `Define two ${isVib ? "vibration" : "voltage"} levels: ≈ ${useS} ${unit} and ≈ ${testS} ${unit}.`,
      "Run at least 3 units per stress level to failure or end of test.",
      "Log all failure times and inspect each failed unit for root cause.",
      "Fit failure times to Weibull using Life Data Analysis (next step).",
      "Fit the IPL model across stress levels to calibrate n.",
      "Project B10 life and MTBF at the use stress level.",
    ],
    toolLink: { label: "ALT Calculator (IPL Model)", href: "/alt" },
  };
}

function enduranceStep(samples: number, weeks: number, cl: number, chi2: number): ProgramStep {
  const totalHrs = weeks * 168 * samples;
  const demoMtbf = Math.round((2 * totalHrs) / (chi2 * 2));
  return {
    id: "endurance", stepPhase: "Quantification",
    method: "Life-Test", title: "Endurance / Life Test",
    subtitle: "Mechanical cycle accumulation at use rate",
    rationale: "Mechanical wear (bearings, seals, gears) cannot be accelerated — speeding up cycles changes the failure mode. The test must run at the actual use rate. Accumulated cycle data feeds directly into Life Data Analysis for B10 life estimation.",
    color: "border-blue-300 bg-blue-50 dark:bg-blue-950/30",
    headerColor: "bg-blue-600", badgeColor: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
    icon: Activity,
    parameters: [
      { label: "Test units",                     value: `${samples} units` },
      { label: "Duration per unit",              value: `${weeks} weeks (${(weeks * 168).toLocaleString()} hrs)` },
      { label: "Total unit-hours",               value: `${totalHrs.toLocaleString()} hrs` },
      { label: "Demonstrable MTBF (0 failures)", value: `${demoMtbf.toLocaleString()} hrs`, note: `At ${cl}% confidence` },
      { label: "Cycle target",                   value: "Design life × 1.5 – 2× margin (minimum)" },
    ],
    protocol: [
      "Define duty cycle: cycles per hour, load profile, environmental conditions.",
      "Calculate total cycle target = design life × 1.5–2× margin.",
      "Instrument units: log cycle count, temperature, and current draw.",
      "Inspect every 500 hrs or 5% of test duration — record wear measurements.",
      "Log all failures with exact cycle count, symptom, and root cause.",
      "Feed failure data into Life Data Analysis (next step) for B10 life estimation.",
    ],
    toolLink: { label: "Life Data Analysis", href: "/life-data" },
  };
}

function lifeDataStep(): ProgramStep {
  return {
    id: "life-data", stepPhase: "Analysis",
    method: "Life-Data", title: "Life Data Analysis — Weibull Fitting",
    subtitle: "Fit failure times from test to a statistical distribution",
    rationale: "Raw failure times from ALT, MEOST, or endurance testing are meaningless without a distribution fit. Weibull analysis gives you B10 life, MTBF at use conditions, and the shape parameter β — which tells you whether failures are random (β≈1), wear-out (β>1), or infant mortality (β<1). This output feeds directly into the Reliability Demo step.",
    color: "border-sky-300 bg-sky-50 dark:bg-sky-950/30",
    headerColor: "bg-sky-600", badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300",
    icon: LineChart,
    parameters: [
      { label: "Input data",         value: "Failure times (or suspensions) from the quantification test" },
      { label: "Distribution",       value: "Weibull (most common) — also Lognormal, Exponential" },
      { label: "Fitting method",     value: "Maximum Likelihood Estimation (MLE)" },
      { label: "Key outputs",        value: "β (shape), η (scale), B10 life, MTBF at use conditions" },
      { label: "Confidence bounds",  value: "90% Fisher-matrix bounds on B10 life and reliability" },
    ],
    protocol: [
      "Enter all failure times from the quantification test — include suspensions (units still running).",
      "Select Weibull distribution; run MLE to fit β and η.",
      "Check β: <1 = infant mortality (process issue), ≈1 = random/exponential, >1 = wear-out.",
      "Read B10 life at use conditions using the Arrhenius or IPL acceleration model.",
      "Compare B10 life (with lower confidence bound) vs. the reliability target.",
      "If B10 lower bound > target, proceed to Reliability Demo. Otherwise redesign.",
    ],
    toolLink: { label: "Life Data Analysis", href: "/life-data" },
  };
}

function reliabilityDemoStep(samples: number, weeks: number, mtbf: number, cl: number, chi2: number): ProgramStep {
  const totalHrs       = samples * weeks * 168;
  const requiredHrsPer = Math.ceil((chi2 / (2 * samples)) * mtbf);
  const useSuccess     = requiredHrsPer <= weeks * 168;
  const demoMtbf0      = Math.round((2 * totalHrs) / chi2);

  return {
    id: "reliability-demo", stepPhase: "Compliance",
    method: useSuccess ? "Success-Test" : "Time-Terminated",
    title: useSuccess ? "Reliability Demo — Zero-Failure Success Test" : "Reliability Demo — Time-Terminated (χ²)",
    subtitle: useSuccess
      ? `${samples} units × ${requiredHrsPer.toLocaleString()} hrs → demonstrates MTBF ≥ ${mtbf.toLocaleString()} hrs at ${cl}%`
      : `${samples} units × ${weeks} weeks → demonstrates MTBF ≥ ${demoMtbf0.toLocaleString()} hrs at ${cl}%`,
    rationale: useSuccess
      ? `With ${samples} samples, a zero-failure success test is the most efficient compliance method. All units must survive ${requiredHrsPer.toLocaleString()} hrs — any failure fails the test. Use after Life Data Analysis confirms the design has margin.`
      : `A time-terminated test runs ${samples} units for a fixed duration and uses the chi-squared distribution to calculate demonstrated MTBF. With ${totalHrs.toLocaleString()} total unit-hours, zero failures demonstrates MTBF ≥ ${demoMtbf0.toLocaleString()} hrs at ${cl}% confidence.`,
    color: "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
    headerColor: "bg-emerald-600", badgeColor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300",
    icon: CheckCircle2,
    parameters: useSuccess ? [
      { label: "Sample size",                    value: `${samples} units` },
      { label: "Required time per unit",         value: `${requiredHrsPer.toLocaleString()} hrs`, note: `χ²(${cl}%, 2) ÷ (2×${samples}) × MTBF` },
      { label: "Failures allowed",               value: "0 — any failure fails the test" },
      { label: "Demonstrated MTBF (0 failures)", value: `≥ ${mtbf.toLocaleString()} hrs at ${cl}%` },
    ] : [
      { label: "Sample size",                    value: `${samples} units` },
      { label: "Duration per unit",              value: `${weeks * 168} hrs (${weeks} weeks)` },
      { label: "Total unit-hours",               value: `${totalHrs.toLocaleString()} hrs` },
      { label: "Demonstrated MTBF (0 failures)", value: `${demoMtbf0.toLocaleString()} hrs at ${cl}%` },
      { label: "MTBF target",                    value: `${Math.round(mtbf).toLocaleString()} hrs` },
    ],
    protocol: [
      `Place all ${samples} units under rated load and environmental stress simultaneously.`,
      "Monitor continuously — log every failure with exact time, symptom, and root cause.",
      useSuccess
        ? `If all ${samples} units survive ${requiredHrsPer.toLocaleString()} hrs with zero failures → PASS at ${cl}%.`
        : `At ${weeks * 168} hrs per unit, calculate demonstrated MTBF using χ² tables — compare vs. target.`,
      "Document test report: unit IDs, start/end times, conditions, pass/fail verdict.",
      "Submit test report to design review for compliance sign-off.",
    ],
    toolLink: { label: "Reliability Demo Calculator", href: "/reliability-demo" },
  };
}

// ─── Program builder ──────────────────────────────────────────────────────────

function buildProgram(s: WizardState): ProgramStep[] {
  if (s.phases.length === 0 || !s.goal || s.stresses.length === 0) return [];

  const hasPhase = (p: Phase) => s.phases.includes(p);
  const has      = (t: StressType) => s.stresses.includes(t);
  const multi    = s.stresses.length >= 2;

  // "most advanced" phase drives program decisions
  const phaseOrder: Phase[] = ["early-design", "detail-design", "prototype", "production"];
  const maxPhase = phaseOrder.slice().reverse().find(p => hasPhase(p)) ?? "early-design";

  const samples     = Math.max(1, parseInt(s.sampleCount)   || 10);
  const weeks       = Math.max(1, parseInt(s.durationWeeks) || 8);
  const mtbf        = parseFloat(s.mtbfTarget)  || 5000;
  const useTempNum  = parseFloat(s.useTemp)     || 40;
  const testTempNum = parseFloat(s.maxTestTemp) || 85;
  const cl          = s.confidenceLevel;
  const chi2Map: Record<number,number> = { 60:1.832, 80:3.219, 90:4.605, 95:5.991 };
  const chi2        = chi2Map[cl] ?? 4.605;

  const stressLabels: Record<StressType, string> = {
    thermal:"Thermal", vibration:"Vibration", voltage:"Voltage", humidity:"Humidity", cycles:"Mechanical Cycles",
  };
  const selectedLabels = s.stresses.map(st => stressLabels[st]).join(", ");

  const steps: ProgramStep[] = [];

  // ── Step 1: Discovery ──────────────────────────────────────────────────────
  // HALT if early-design is one of the selected phases, or goal is find-failures
  const needsHalt = hasPhase("early-design") || s.goal === "find-failures";
  if (needsHalt) {
    steps.push(haltStep(selectedLabels));
  }

  // ── Step 2: Quantification ─────────────────────────────────────────────────
  // Skip only if purely compliance goal AND the most advanced phase is production
  const needsQuantification = !(s.goal === "demonstrate-compliance" && maxPhase === "production");
  // Also skip if goal is purely find-failures AND no prototype/production phase selected
  const onlyEarlyOrDetail = s.phases.every(p => p === "early-design" || p === "detail-design");
  const skipQuant = s.goal === "find-failures" && onlyEarlyOrDetail;

  if (needsQuantification && !skipQuant) {
    if (multi || has("humidity")) {
      steps.push(meostStep(s.stresses, useTempNum, samples, weeks));
    } else if (has("thermal")) {
      steps.push(altArrheniusStep(useTempNum, testTempNum, samples, weeks, cl));
    } else if (has("vibration") || has("voltage")) {
      steps.push(altIplStep(s.stresses, samples));
    } else if (has("cycles")) {
      steps.push(enduranceStep(samples, weeks, cl, chi2));
    }
  }

  // ── Step 3: Analysis ───────────────────────────────────────────────────────
  const hasQuant = steps.some(st => st.stepPhase === "Quantification");
  if (hasQuant) {
    steps.push(lifeDataStep());
  }

  // ── Step 4: Compliance demonstration ──────────────────────────────────────
  // Include if goal is compliance, or prototype/production is among selected phases
  const needsDemo =
    s.goal === "demonstrate-compliance" ||
    hasPhase("prototype") ||
    hasPhase("production");

  if (needsDemo) {
    steps.push(reliabilityDemoStep(samples, weeks, mtbf, cl, chi2));
  }

  return steps;
}

// ─── Option card (single-select) ─────────────────────────────────────────────

function OptionCard<T extends string>({
  value, selected, onSelect, icon: Icon, label, description, disabled, disabledReason,
}: {
  value: T; selected: boolean; onSelect: (v: T) => void;
  icon?: React.ElementType; label: string; description?: string;
  disabled?: boolean; disabledReason?: string;
}) {
  return (
    <button
      onClick={() => !disabled && onSelect(value)}
      disabled={disabled}
      aria-pressed={!disabled && selected}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150",
        disabled
          ? "border-border/40 bg-muted/20 opacity-50 cursor-not-allowed"
          : selected
            ? "border-primary bg-primary/5 shadow-sm"
            : "border-border hover:border-primary/40 hover:bg-muted/50"
      )}
    >
      <div className="flex items-start gap-3">
        {Icon && <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", disabled ? "text-muted-foreground/50" : selected ? "text-primary" : "text-muted-foreground")} />}
        <div className="flex-1">
          <p className={cn("text-sm font-medium", disabled ? "text-muted-foreground/60" : selected ? "text-primary" : "text-foreground")}>{label}</p>
          {description && !disabledReason && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
          {disabledReason && <p className="text-xs text-muted-foreground/70 mt-1 italic">{disabledReason}</p>}
        </div>
        {selected && !disabled && <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
      </div>
    </button>
  );
}

// ─── Check card (multi-select, generic) ──────────────────────────────────────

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
          "w-4 h-4 rounded border-2 shrink-0 mt-0.5 flex items-center justify-center transition-colors",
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

// ─── Step section wrapper ─────────────────────────────────────────────────────

function StepSection({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-3 bg-muted/40 border-b border-border flex items-center gap-3">
        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
          {num}
        </span>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      </div>
      <div className="p-5 space-y-3">{children}</div>
    </div>
  );
}

// ─── Program step card ────────────────────────────────────────────────────────

function ProgramStepCard({ step, index, total }: { step: ProgramStep; index: number; total: number }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={cn("rounded-xl border-2 overflow-hidden", step.color)}>
      {/* Header */}
      <button
        className={cn("w-full px-5 py-4 text-white text-left flex items-start gap-3", step.headerColor)}
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <step.icon className="w-4 h-4 opacity-90" />
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", step.badgeColor)}>{step.stepPhase}</span>
            <span className="text-xs opacity-70 font-mono ml-auto">Step {index + 1} of {total}</span>
          </div>
          <h3 className="text-base font-bold">{step.title}</h3>
          <p className="text-xs opacity-85 mt-0.5">{step.subtitle}</p>
        </div>
        <div className="shrink-0 mt-1 opacity-70">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {open && (
        <div className="p-5 space-y-5">
          {/* Rationale */}
          <p className="text-sm text-foreground leading-relaxed">{step.rationale}</p>

          {/* Parameters */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Test parameters</h4>
            <div className="space-y-2">
              {step.parameters.map((p, i) => (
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

          {/* Protocol */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Protocol</h4>
            <ol className="space-y-1.5">
              {step.protocol.map((s, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className="w-5 h-5 rounded-full bg-foreground/10 text-foreground text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-foreground leading-relaxed">{s}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Tool link */}
          {step.toolLink && (
            <div className="pt-1 border-t border-border">
              <Link href={step.toolLink.href}>
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowRight className="w-3.5 h-3.5" />
                  Open {step.toolLink.label}
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Static data ──────────────────────────────────────────────────────────────

const PHASES: { value: Phase; label: string; description: string; icon: React.ElementType }[] = [
  { value: "early-design",  label: "No hardware yet",                  description: "Working from drawings, simulations, or CAD only — no physical parts to test.", icon: Target },
  { value: "detail-design", label: "First engineering samples arrived", description: "Have initial physical parts, but the design is still actively changing.", icon: AlertTriangle },
  { value: "prototype",     label: "Verification hardware is ready",    description: "Have stable prototype hardware — ready to run formal, documented tests.", icon: FlaskConical },
  { value: "production",    label: "Design is frozen / in production",  description: "Design is fully released; validating that production builds hit the spec.", icon: CheckCircle2 },
];

const GOALS: { value: Goal; label: string; description: string; icon: React.ElementType }[] = [
  { value: "find-failures",          label: "Find & remove failure modes",      description: "Discover what breaks, when, and why — before committing to production tooling.", icon: AlertTriangle },
  { value: "quantify-life",          label: "Quantify product life",             description: "Measure MTBF, B10 life, or warranty return rate under real-world stress.",       icon: TrendingUp },
  { value: "demonstrate-compliance", label: "Demonstrate compliance to a spec", description: "Statistically prove the design meets its MTBF or B10 life target.",             icon: CheckCircle2 },
];

const STRESSES: { value: StressType; label: string; description: string; icon: React.ElementType }[] = [
  { value: "thermal",   label: "Thermal (temperature)",        description: "Insulation aging, solder fatigue, polymer creep.",                         icon: Thermometer },
  { value: "vibration", label: "Vibration / mechanical shock", description: "Structural fatigue, connector fretting, bearing wear.",                     icon: Wind },
  { value: "voltage",   label: "Electrical / voltage stress",  description: "Dielectric breakdown, electromigration, capacitor or MOSFET failure.",      icon: Cpu },
  { value: "cycles",    label: "Mechanical cycles (wear)",     description: "Door hinges, seals, pumps, gears — wear-out at use rate.",                  icon: RotateCcw },
  { value: "humidity",  label: "Humidity / corrosion",         description: "Moisture ingress, corrosion, electrochemical migration.",                    icon: Activity },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TestPlanner() {
  const [state, setState] = useState<WizardState>({
    phases: [], goal: "", mtbfTarget: "5000", confidenceLevel: 90,
    stresses: [], useTemp: "40", maxTestTemp: "85", sampleCount: "10", durationWeeks: "8",
  });

  const set = <K extends keyof WizardState>(key: K, val: WizardState[K]) =>
    setState(prev => ({ ...prev, [key]: val }));

  const togglePhase = (p: Phase) =>
    setState(prev => {
      const newPhases = prev.phases.includes(p)
        ? prev.phases.filter(x => x !== p)
        : [...prev.phases, p];
      const goalValid = !prev.goal || newPhases.length === 0 ||
        goalAvailability(newPhases, prev.goal as Goal).available;
      return { ...prev, phases: newPhases, goal: goalValid ? prev.goal : "" };
    });

  const toggleStress = (v: StressType) =>
    setState(prev => ({
      ...prev,
      stresses: prev.stresses.includes(v) ? prev.stresses.filter(s => s !== v) : [...prev.stresses, v],
    }));

  const hasThermal   = state.stresses.includes("thermal");
  const canGenerate  = !!(state.phases.length > 0 && state.goal && state.stresses.length > 0);
  const program      = useMemo(() => buildProgram(state), [state]);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-2xl mx-auto">
        <VVBanner activeHref="/test-planner" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="test-planner"
            toolLabel="Test Plan"
            getCurrentSnapshot={() => ({
              config: { state },
              results: null,
            })}
            onLoad={art => {
              const c = art.config as { state?: WizardState };
              if (c.state) setState(c.state);
            }}
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-teal-500" />
            Reliability Test Planner
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            Answer three questions — get a complete, sequenced test program
          </p>
        </div>

        {/* Step 1 */}
        <StepSection num={1} title="Which of these describes your current situation? (select all that apply)">
          {PHASES.map(p => (
            <CheckCard key={p.value}
              selected={state.phases.includes(p.value)}
              onToggle={() => togglePhase(p.value)}
              icon={p.icon} label={p.label} description={p.description} />
          ))}
        </StepSection>

        {/* Step 2 */}
        <StepSection num={2} title="What is the primary goal of this test?">
          {GOALS.map(g => {
            const avail = goalAvailability(state.phases, g.value);
            return (
              <OptionCard key={g.value} value={g.value} selected={state.goal === g.value}
                onSelect={v => set("goal", v)} icon={g.icon} label={g.label} description={g.description}
                disabled={!avail.available}
                disabledReason={!avail.available ? avail.reason : undefined} />
            );
          })}

          {state.goal && state.goal !== "find-failures" && (
            <div className="pt-3 space-y-4 border-t border-border mt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">MTBF target (hours)</Label>
                <Input type="number" value={state.mtbfTarget} onChange={e => set("mtbfTarget", e.target.value)}
                  placeholder="e.g. 5000" className="max-w-xs" />
                <p className="text-xs text-muted-foreground">The reliability requirement this test must demonstrate or quantify against.</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Confidence level</Label>
                <div className="flex gap-2 flex-wrap">
                  {[60, 80, 90, 95].map(cl => (
                    <button key={cl} onClick={() => set("confidenceLevel", cl)}
                      className={cn("px-4 py-1.5 rounded-lg border text-sm font-medium transition-all",
                        state.confidenceLevel === cl ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40 text-muted-foreground"
                      )}>
                      {cl}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </StepSection>

        {/* Step 3 */}
        <StepSection num={3} title="Which stresses drive failures in your product? (select all that apply)">
          {STRESSES.map(s => (
            <CheckCard key={s.value} selected={state.stresses.includes(s.value)}
              onToggle={() => toggleStress(s.value)} icon={s.icon} label={s.label} description={s.description} />
          ))}

          {hasThermal && (
            <div className="pt-3 border-t border-border space-y-3 mt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Typical operating temperature (°C)</Label>
                <Input type="number" value={state.useTemp} onChange={e => set("useTemp", e.target.value)} className="max-w-xs" placeholder="e.g. 40" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Maximum test temperature available (°C)</Label>
                <Input type="number" value={state.maxTestTemp} onChange={e => set("maxTestTemp", e.target.value)} className="max-w-xs" placeholder="e.g. 85" />
              </div>
            </div>
          )}

          {state.stresses.length > 0 && (
            <div className="pt-3 border-t border-border space-y-3 mt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Available test samples (units)</Label>
                <Input type="number" value={state.sampleCount} onChange={e => set("sampleCount", e.target.value)} className="max-w-xs" placeholder="e.g. 10" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Test duration budget (weeks)</Label>
                <Input type="number" value={state.durationWeeks} onChange={e => set("durationWeeks", e.target.value)} className="max-w-xs" placeholder="e.g. 8" />
              </div>
            </div>
          )}
        </StepSection>

        {/* ── Program output ─────────────────────────────────────────────── */}
        {canGenerate && program.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Recommended Test Program
                <span className="ml-2 text-xs font-normal text-muted-foreground font-mono">
                  {program.length} test{program.length > 1 ? "s" : ""} · run in sequence
                </span>
              </h2>
            </div>
            {/* Flow indicator */}
            <div className="flex items-center gap-1 flex-wrap">
              {program.map((step, i) => (
                <div key={step.id} className="flex items-center gap-1">
                  <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", step.badgeColor)}>
                    {i + 1}. {step.method}
                  </span>
                  {i < program.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                </div>
              ))}
            </div>
            {program.map((step, i) => (
              <ProgramStepCard key={step.id} step={step} index={i} total={program.length} />
            ))}
          </div>
        ) : canGenerate ? (
          <div className="border border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
            No program matched your inputs — try adjusting your goal or stress selection.
          </div>
        ) : (
          <div className="border border-dashed border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
            Complete all three steps above to generate your test program.
          </div>
        )}
      </div>
    </Layout>
  );
}
