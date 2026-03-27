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
  LineChart, TrendingUp, Check,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "early-design" | "detail-design" | "prototype" | "production";
type Goal  = "find-failures" | "quantify-life" | "demonstrate-compliance";
type StressType = "thermal" | "vibration" | "voltage" | "humidity" | "cycles";

interface WizardState {
  phase:           Phase | "";
  goal:            Goal  | "";
  mtbfTarget:      string;
  confidenceLevel: number;
  stresses:        StressType[];
  useTemp:         string;
  maxTestTemp:     string;
  sampleCount:     string;
  durationWeeks:   string;
}

interface Recommendation {
  method:       string;
  title:        string;
  subtitle:     string;
  rationale:    string;
  color:        string;
  headerColor:  string;
  icon:         React.ElementType;
  parameters:   { label: string; value: string; note?: string }[];
  protocol:     string[];
  alternatives: { method: string; when: string }[];
  toolLink?:    { label: string; href: string };
}

// ─── Decision logic ───────────────────────────────────────────────────────────

function getRecommendation(s: WizardState): Recommendation | null {
  if (!s.phase || !s.goal || s.stresses.length === 0) return null;

  const has  = (t: StressType) => s.stresses.includes(t);
  const multi = s.stresses.length >= 2;

  const samples     = Math.max(1, parseInt(s.sampleCount)   || 10);
  const weeks       = Math.max(1, parseInt(s.durationWeeks) || 8);
  const mtbf        = parseFloat(s.mtbfTarget)  || 5000;
  const useTempNum  = parseFloat(s.useTemp)     || 40;
  const testTempNum = parseFloat(s.maxTestTemp) || 85;
  const cl          = s.confidenceLevel;
  const chi2Map: Record<number, number> = { 60: 1.832, 80: 3.219, 90: 4.605, 95: 5.991 };
  const chi2        = chi2Map[cl] ?? 4.605;

  const stressLabels: Record<StressType, string> = {
    thermal:   "Thermal",
    vibration: "Vibration",
    voltage:   "Electrical/Voltage",
    humidity:  "Humidity",
    cycles:    "Mechanical Cycles",
  };
  const selectedLabels = s.stresses.map(st => stressLabels[st]).join(", ");

  // ── HALT — always first if early design or goal is finding failures ────────
  if (s.phase === "early-design" || s.goal === "find-failures") {
    return {
      method: "HALT",
      title: "HALT — Highly Accelerated Life Testing",
      subtitle: "Step-stress to operating & destruct limits",
      rationale: `You are in early design with the goal of discovering failure modes before committing to DVT hardware. HALT applies stepped thermal and vibration stresses well beyond the product's rated limits to expose design weaknesses quickly. Each failure found in HALT costs orders of magnitude less to fix than one found in validation or in the field. All stresses you selected (${selectedLabels}) will be represented in the HALT protocol.`,
      color: "border-amber-300 bg-amber-50 dark:bg-amber-950/30",
      headerColor: "bg-amber-500",
      icon: Zap,
      parameters: [
        { label: "Thermal step start",    value: "−30 °C (or lowest achievable)" },
        { label: "Thermal step end",      value: "+85 °C minimum", note: "10 °C increments, 10 min dwell each" },
        { label: "Vibration step start",  value: "5 G rms" },
        { label: "Vibration step end",    value: "40+ G rms", note: "5 G increments, 10 min dwell each" },
        { label: "Combined stress phase", value: "Thermal + vibration simultaneously", note: "After individual axes complete" },
        { label: "Failure criterion",     value: "Any functional loss or out-of-spec reading" },
      ],
      protocol: [
        "Power up the DUT and confirm full functionality at ambient.",
        "Step temperature down to the Lower Operating Limit (LOL) — log the first functional failure.",
        "Step temperature up to the Upper Operating Limit (UOL) — log the first functional failure.",
        "Step vibration from 5 G to the destruct limit — log each failure with stress level and symptom.",
        "Run combined thermal + vibration simultaneously to the combined destruct limits.",
        "Document all failures: stress level, symptom, root cause, photograph.",
        "Implement corrective actions and repeat until no new failure modes appear.",
      ],
      alternatives: [
        { method: "ALT — Arrhenius",  when: "After HALT, to quantify field life at operating temperature" },
        { method: "MEOST",            when: "When you need all stresses combined in a single compressed test schedule" },
      ],
      toolLink: { label: "HALT Protocol Planner", href: "/halt" },
    };
  }

  // ── MEOST — multiple stresses selected ────────────────────────────────────
  if (multi || has("humidity")) {
    const tempRange = `${useTempNum - 40} °C to ${useTempNum + 50} °C`;
    return {
      method: "MEOST",
      title: "MEOST — Multi-Environment Overstress Testing",
      subtitle: `Stresses combined: ${selectedLabels}`,
      rationale: `You selected ${s.stresses.length} stresses (${selectedLabels}). MEOST applies all of these simultaneously in a single compressed test protocol — often revealing failures that single-stress tests miss entirely, because real products fail from the synergistic interaction of stresses, not from each one alone. It is significantly faster than running each stress in series.`,
      color: "border-teal-300 bg-teal-50 dark:bg-teal-950/30",
      headerColor: "bg-teal-600",
      icon: Layers,
      parameters: [
        { label: "Temperature range",  value: tempRange,                               note: "Beyond rated spec limits" },
        { label: "Vibration level",    value: has("vibration") ? "8 – 15 G rms" : "N/A — not selected", note: has("vibration") ? "Applied simultaneously with thermal" : undefined },
        { label: "Humidity",           value: has("humidity")  ? "85 – 95 % RH"  : "N/A — not selected", note: has("humidity") ? "During dwell periods" : undefined },
        { label: "Voltage cycling",    value: has("voltage")   ? "±15 % of rated voltage" : "N/A — not selected" },
        { label: "Sample size",        value: `${Math.max(3, Math.round(samples * 0.6))} units minimum` },
        { label: "Estimated duration", value: `${Math.max(2, Math.round(weeks * 0.4))} weeks`, note: "vs. months for sequential single-stress tests" },
      ],
      protocol: [
        `Define the multi-stress profile for all ${s.stresses.length} stresses: temperature range, ${has("vibration") ? "vibration G-level, " : ""}${has("humidity") ? "humidity level, " : ""}${has("voltage") ? "voltage swing." : "."}`,
        "Apply power cycling to the DUT simultaneously with all environmental stresses.",
        "Run thermal cycling with the remaining stresses overlaid throughout.",
        "Monitor for intermittent failures using automated functional testing.",
        "Investigate all failures immediately — MEOST is a discovery tool, not a strict pass/fail test.",
        "Iterate until no new failure modes are found across multiple complete cycles.",
      ],
      alternatives: [
        { method: "HALT",             when: "Prefer to step each stress individually to find destruct limits first" },
        { method: "ALT — Arrhenius",  when: "You can isolate thermal as the clear dominant stress and need life quantification" },
      ],
      toolLink: { label: "MEOST Protocol Planner", href: "/meost" },
    };
  }

  // ── Single-stress paths below ─────────────────────────────────────────────

  // ALT Arrhenius — thermal only, quantify life
  if (has("thermal") && s.goal === "quantify-life") {
    const Ea      = 0.7;
    const k       = 8.617e-5;
    const AF      = Math.exp((Ea / k) * (1 / (useTempNum + 273.15) - 1 / (testTempNum + 273.15)));
    const testHrs = weeks * 168;
    const simHrs  = Math.round(testHrs * AF);
    const minSamp = Math.max(3, Math.ceil(samples / 3));
    return {
      method: "ALT-Arrhenius",
      title: "ALT — Arrhenius Thermal Acceleration",
      subtitle: `Acceleration factor ≈ ${Math.round(AF)}× at ${testTempNum} °C`,
      rationale: `Thermal stress is your dominant failure driver. Running the test at ${testTempNum} °C instead of ${useTempNum} °C accelerates the failure mechanism by approximately ${Math.round(AF)}× (Ea = 0.7 eV — typical for motor windings, polymer insulation, and solder joints). Your ${weeks}-week test simulates approximately ${simHrs.toLocaleString()} field hours.`,
      color: "border-orange-300 bg-orange-50 dark:bg-orange-950/30",
      headerColor: "bg-orange-500",
      icon: Thermometer,
      parameters: [
        { label: "Use temperature",     value: `${useTempNum} °C`,             note: "Typical operating environment" },
        { label: "Test temperature",    value: `${testTempNum} °C`,            note: "Confirm no new failure mode is introduced" },
        { label: "Acceleration factor", value: `${Math.round(AF)}×`,           note: "Ea = 0.7 eV — adjust for your failure mechanism" },
        { label: "Simulated field life",value: `${simHrs.toLocaleString()} hrs`, note: `Per ${weeks}-week test` },
        { label: "Minimum samples",     value: `${minSamp} units`,             note: "More samples → tighter confidence interval on B10 life" },
        { label: "Confidence level",    value: `${cl}%` },
      ],
      protocol: [
        `Place ${minSamp} units in a thermal chamber set to ${testTempNum} °C.`,
        "Apply rated electrical load (or representative duty cycle) throughout.",
        "Inspect units at regular intervals — every 168 hrs minimum.",
        "Log the exact time-to-failure for each unit; record symptom and failure mode.",
        "Fit failure times to a Weibull distribution using Life Data Analysis.",
        "Apply the Arrhenius model to project B10 life and MTBF at the use temperature.",
        "If margin < 2× vs. the target, investigate a design improvement and retest.",
      ],
      alternatives: [
        { method: "HALT",              when: "Still in early design — find failure modes before quantifying life" },
        { method: "MEOST",             when: "Vibration or humidity also contribute — test them together" },
        { method: "Reliability Demo",  when: "You need statistical pass/fail compliance instead of life quantification" },
      ],
      toolLink: { label: "ALT Calculator", href: "/alt" },
    };
  }

  // ALT IPL — vibration or voltage, quantify life
  if ((has("vibration") || has("voltage")) && s.goal === "quantify-life") {
    const isVib   = has("vibration");
    const n       = isVib ? 4 : 9;
    const useS    = isVib ? 3  : 12;
    const testS   = isVib ? 10 : 20;
    const AF      = Math.pow(testS / useS, n);
    const label   = isVib ? "G rms" : "V";
    return {
      method: "ALT-IPL",
      title: "ALT — Inverse Power Law Acceleration",
      subtitle: `Stress: ${isVib ? "Vibration" : "Voltage"} | n ≈ ${n} | AF ≈ ${Math.round(AF)}×`,
      rationale: `${isVib ? "Vibration" : "Voltage"} stress follows the Inverse Power Law: AF = (S_test / S_use)^n. With n ≈ ${n} for ${isVib ? "vibration" : "voltage"}, testing at ${testS} ${label} vs. use conditions of ${useS} ${label} gives an acceleration factor of approximately ${Math.round(AF)}×. Two stress levels are needed to calibrate n for your specific design.`,
      color: "border-orange-300 bg-orange-50 dark:bg-orange-950/30",
      headerColor: "bg-orange-500",
      icon: isVib ? Wind : Cpu,
      parameters: [
        { label: "Stress type",         value: isVib ? "Vibration (G rms)" : "Voltage (V)" },
        { label: "Use stress level",    value: `${useS} ${label}` },
        { label: "Test stress level",   value: `${testS} ${label}`,  note: "Must remain below HALT destruct limit" },
        { label: "Stress exponent (n)", value: `${n}`,               note: `Typical for ${isVib ? "vibration" : "voltage"} — calibrate with two stress levels` },
        { label: "Acceleration factor", value: `≈ ${Math.round(AF)}×` },
        { label: "Minimum samples",     value: "3 units per stress level (2+ levels recommended)" },
      ],
      protocol: [
        `Define two ${isVib ? "vibration" : "voltage"} levels: lower (≈ ${useS} ${label}) and higher (≈ ${testS} ${label}).`,
        "Run at least 3 units per stress level to failure or end of test.",
        "Log all failure times and inspect each failed unit for root cause.",
        "Fit failure times to a Weibull distribution using Life Data Analysis.",
        "Fit the IPL model across stress levels to estimate n (stress exponent).",
        "Project B10 life and MTBF at the use stress level.",
        "Verify no new failure mode was introduced by the elevated stress.",
      ],
      alternatives: [
        { method: "HALT",             when: "Still in early design — discover failure limits first" },
        { method: "ALT — Arrhenius",  when: "Thermal is actually the more dominant failure driver" },
      ],
      toolLink: { label: "ALT Calculator (IPL Model)", href: "/alt" },
    };
  }

  // Endurance / mechanical cycles
  if (has("cycles")) {
    const totalUnitHrs = weeks * 168 * samples;
    const demoMtbf     = Math.round((2 * totalUnitHrs) / (chi2 * 2));
    return {
      method: "Life-Test",
      title: "Endurance / Life Test",
      subtitle: "Mechanical cycle accumulation at use rate",
      rationale: `Mechanical wear (bearings, seals, gears, actuators) typically cannot be accelerated — increasing cycle speed changes the failure mode. The test must run at the actual use rate. With ${samples} units over ${weeks} weeks you accumulate ${totalUnitHrs.toLocaleString()} total unit-hours, able to demonstrate MTBF ≥ ${demoMtbf.toLocaleString()} hrs at ${cl}% confidence with zero failures.`,
      color: "border-blue-300 bg-blue-50 dark:bg-blue-950/30",
      headerColor: "bg-blue-600",
      icon: Activity,
      parameters: [
        { label: "Test units",                       value: `${samples} units` },
        { label: "Test duration per unit",           value: `${weeks} weeks (${(weeks * 168).toLocaleString()} hrs)` },
        { label: "Total unit-hours",                 value: `${totalUnitHrs.toLocaleString()} hrs` },
        { label: "Demonstrable MTBF (0 failures)",   value: `${demoMtbf.toLocaleString()} hrs`, note: `At ${cl}% confidence` },
        { label: "Cycle target",                     value: "Design life × 1.5–2× margin (minimum)" },
      ],
      protocol: [
        "Define the duty cycle: cycles per hour, load profile, and environmental conditions.",
        "Calculate the total cycle target based on product design life plus a 1.5–2× margin.",
        "Instrument units with sensors to log cycle count, temperature, and current draw.",
        "Inspect units at regular intervals — every 500 hrs or 5% of test duration.",
        "Log all functional changes, wear measurements, and failures with exact cycle count.",
        "At test completion, compare accumulated cycles vs. target — pass or fail.",
        "Fit any failure data to Weibull using Life Data Analysis to estimate B10 life.",
      ],
      alternatives: [
        { method: "HALT",             when: "Still in early design — find failure modes first" },
        { method: "ALT — Arrhenius",  when: "Thermal also contributes significantly to the wear rate" },
      ],
      toolLink: { label: "Life Data Analysis", href: "/life-data" },
    };
  }

  // Demonstrate compliance
  if (s.goal === "demonstrate-compliance") {
    const requiredHrsPer = Math.ceil((chi2 / (2 * samples)) * mtbf);
    const totalHrs       = samples * weeks * 168;
    const demoMtbf0      = Math.round((2 * totalHrs) / chi2);
    const useSuccessTest = requiredHrsPer <= weeks * 168;

    if (useSuccessTest) {
      return {
        method: "Success-Test",
        title: "Success Test — Zero-Failure Demonstration",
        subtitle: `${samples} units × ${requiredHrsPer.toLocaleString()} hrs each`,
        rationale: `With ${samples} samples and ${weeks} weeks available, a zero-failure success test is the most sample-efficient compliance approach. If all ${samples} units survive ${requiredHrsPer.toLocaleString()} hours with no failures, you statistically demonstrate MTBF ≥ ${mtbf.toLocaleString()} hours at ${cl}% confidence. This is the method of choice for IEC and MIL compliance when sample counts are limited.`,
        color: "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
        headerColor: "bg-emerald-600",
        icon: CheckCircle2,
        parameters: [
          { label: "Sample size",                      value: `${samples} units` },
          { label: "Required test time per unit",      value: `${requiredHrsPer.toLocaleString()} hrs`, note: `χ²(${cl}%, 2) ÷ (2 × ${samples}) × MTBF target` },
          { label: "Failures allowed",                 value: "0 — any failure is a test failure" },
          { label: "Demonstrated MTBF (0 failures)",   value: `≥ ${mtbf.toLocaleString()} hrs`,          note: `At ${cl}% confidence` },
          { label: "Total test weeks (parallel)",      value: `${Math.ceil(requiredHrsPer / 168)} weeks` },
        ],
        protocol: [
          `Place all ${samples} units under test simultaneously at rated conditions.`,
          "Apply full rated load and representative environmental stress throughout.",
          "Monitor for failures continuously or at regular check-in intervals.",
          "If any unit fails, the test fails — stop and investigate before restarting.",
          `If all ${samples} units survive ${requiredHrsPer.toLocaleString()} hrs with zero failures, the test passes at ${cl}% confidence.`,
          "Document the test report: unit IDs, start/end times, environmental conditions, pass/fail verdict.",
        ],
        alternatives: [
          { method: "Time-Terminated (χ²)",  when: "You can accept some failures and still demonstrate the MTBF target" },
          { method: "Sequential SPRT",        when: "You want testing to stop as soon as the decision is statistically clear" },
        ],
        toolLink: { label: "Reliability Demo Calculator", href: "/reliability-demo" },
      };
    }

    return {
      method: "Time-Terminated",
      title: "Time-Terminated Reliability Demonstration",
      subtitle: `χ²-based | ${samples} units × ${weeks} weeks`,
      rationale: `A time-terminated test runs ${samples} units for a fixed duration, accepts a pre-specified number of failures, and uses the chi-squared distribution to calculate the demonstrated MTBF. With ${samples} units over ${weeks} weeks (${totalHrs.toLocaleString()} total unit-hours), you can demonstrate MTBF ≥ ${demoMtbf0.toLocaleString()} hrs at ${cl}% confidence with zero failures.`,
      color: "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
      headerColor: "bg-emerald-600",
      icon: FlaskConical,
      parameters: [
        { label: "Sample size",                      value: `${samples} units` },
        { label: "Test duration per unit",           value: `${weeks * 168} hrs (${weeks} weeks)` },
        { label: "Total unit-hours",                 value: `${totalHrs.toLocaleString()} hrs` },
        { label: "Demonstrated MTBF (0 failures)",   value: `${demoMtbf0.toLocaleString()} hrs`, note: `At ${cl}% confidence` },
        { label: "MTBF target",                      value: `${Math.round(mtbf).toLocaleString()} hrs` },
        { label: "Accept/reject criterion",          value: "Calculated by Reliability Demo tool for each failure count" },
      ],
      protocol: [
        `Place all ${samples} units under test simultaneously.`,
        "Apply rated load and environmental conditions throughout.",
        "Log all failures with exact time-to-failure, symptom, and root cause.",
        `Continue until ${weeks * 168} hours are accumulated per unit (or unit fails).`,
        "Calculate demonstrated MTBF from total accumulated time and failure count using χ² tables.",
        "Compare demonstrated MTBF vs. the target — pass or fail.",
        "Document the complete test report for design review and compliance records.",
      ],
      alternatives: [
        { method: "Success Test",        when: "More samples available and you can afford a zero-failure criterion" },
        { method: "Sequential SPRT",     when: "You want to stop testing as soon as the decision is clear" },
      ],
      toolLink: { label: "Reliability Demo Calculator", href: "/reliability-demo" },
    };
  }

  return null;
}

// ─── Single-select option card ────────────────────────────────────────────────

function OptionCard<T extends string>({
  value, selected, onSelect, icon: Icon, label, description,
}: {
  value: T; selected: boolean; onSelect: (v: T) => void;
  icon?: React.ElementType; label: string; description?: string;
}) {
  return (
    <button
      onClick={() => onSelect(value)}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150",
        selected
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border hover:border-primary/40 hover:bg-muted/50"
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

// ─── Multi-select option card (checkbox style) ────────────────────────────────

function CheckCard({
  value, selected, onToggle, icon: Icon, label, description,
}: {
  value: StressType; selected: boolean; onToggle: (v: StressType) => void;
  icon?: React.ElementType; label: string; description?: string;
}) {
  return (
    <button
      onClick={() => onToggle(value)}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg border-2 transition-all duration-150",
        selected
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border hover:border-primary/40 hover:bg-muted/50"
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

// ─── Step wrapper ─────────────────────────────────────────────────────────────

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

// ─── Data ─────────────────────────────────────────────────────────────────────

const PHASES: { value: Phase; label: string; description: string; icon: React.ElementType }[] = [
  { value: "early-design",  label: "Early / Concept Design",        description: "Architecture defined, no prototype hardware yet — explore and discover weaknesses.", icon: Target },
  { value: "detail-design", label: "Detail Design (pre-DVT)",        description: "Design drawings released, first engineering samples available.",                    icon: AlertTriangle },
  { value: "prototype",     label: "DVT / Prototype Testing",        description: "Design verification hardware available — time to run formal tests.",                icon: FlaskConical },
  { value: "production",    label: "Production Verification",        description: "Design frozen, validating that production builds meet reliability spec.",            icon: CheckCircle2 },
];

const GOALS: { value: Goal; label: string; description: string; icon: React.ElementType }[] = [
  { value: "find-failures",           label: "Find & remove failure modes",        description: "Discover what breaks, when, and why — before committing to production tooling.", icon: AlertTriangle },
  { value: "quantify-life",           label: "Quantify product life",               description: "Measure MTBF, B10 life, or warranty return rate under real-world stress.",       icon: TrendingUp },
  { value: "demonstrate-compliance",  label: "Demonstrate compliance to a spec",   description: "Statistically prove the design meets its MTBF or B10 life target.",             icon: CheckCircle2 },
];

const STRESSES: { value: StressType; label: string; description: string; icon: React.ElementType }[] = [
  { value: "thermal",   label: "Thermal (temperature)",          description: "Insulation aging, solder fatigue, polymer creep — temperature is the dominant driver.",          icon: Thermometer },
  { value: "vibration", label: "Vibration / mechanical shock",   description: "Structural fatigue, connector fretting, bearing wear from vibration or road loads.",              icon: Wind },
  { value: "voltage",   label: "Electrical / voltage stress",    description: "Dielectric breakdown, electromigration, overvoltage failure of capacitors or MOSFETs.",           icon: Cpu },
  { value: "cycles",    label: "Mechanical cycles (wear)",       description: "Door hinges, seals, pumps, gears — wear-out at use rate, typically cannot be accelerated.",       icon: RotateCcw },
  { value: "humidity",  label: "Humidity / corrosion",           description: "Moisture ingress, corrosion, electrochemical migration — often combined with thermal cycling.",   icon: Activity },
];

const CONFIDENCE_LEVELS = [60, 80, 90, 95];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TestPlanner() {
  const [state, setState] = useState<WizardState>({
    phase:           "",
    goal:            "",
    mtbfTarget:      "5000",
    confidenceLevel: 90,
    stresses:        [],
    useTemp:         "40",
    maxTestTemp:     "85",
    sampleCount:     "10",
    durationWeeks:   "8",
  });

  const set = <K extends keyof WizardState>(key: K, val: WizardState[K]) =>
    setState(prev => ({ ...prev, [key]: val }));

  const toggleStress = (v: StressType) =>
    setState(prev => ({
      ...prev,
      stresses: prev.stresses.includes(v)
        ? prev.stresses.filter(s => s !== v)
        : [...prev.stresses, v],
    }));

  const hasThermal = state.stresses.includes("thermal");
  const canGenerate = !!(state.phase && state.goal && state.stresses.length > 0);

  const recommendation = useMemo(() => getRecommendation(state), [state]);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 max-w-2xl mx-auto">
        <VVBanner activeHref="/test-planner" />

        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-teal-500" />
            Reliability Test Planner
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            Answer three questions — get a complete, ready-to-run test plan
          </p>
        </div>

        {/* ── Step 1: Phase ─────────────────────────────────────────────── */}
        <StepSection num={1} title="Where are you in the development process?">
          {PHASES.map(p => (
            <OptionCard
              key={p.value} value={p.value}
              selected={state.phase === p.value}
              onSelect={v => set("phase", v)}
              icon={p.icon} label={p.label} description={p.description}
            />
          ))}
        </StepSection>

        {/* ── Step 2: Goal & Target ─────────────────────────────────────── */}
        <StepSection num={2} title="What is the primary goal of this test?">
          {GOALS.map(g => (
            <OptionCard
              key={g.value} value={g.value}
              selected={state.goal === g.value}
              onSelect={v => set("goal", v)}
              icon={g.icon} label={g.label} description={g.description}
            />
          ))}

          {state.goal && state.goal !== "find-failures" && (
            <div className="pt-3 space-y-4 border-t border-border mt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">MTBF target (hours)</Label>
                <Input
                  type="number" value={state.mtbfTarget}
                  onChange={e => set("mtbfTarget", e.target.value)}
                  placeholder="e.g. 5000" className="max-w-xs"
                />
                <p className="text-xs text-muted-foreground">The reliability requirement this test must demonstrate or quantify against.</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Confidence level</Label>
                <div className="flex gap-2 flex-wrap">
                  {CONFIDENCE_LEVELS.map(cl => (
                    <button
                      key={cl}
                      onClick={() => set("confidenceLevel", cl)}
                      className={cn(
                        "px-4 py-1.5 rounded-lg border text-sm font-medium transition-all",
                        state.confidenceLevel === cl
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/40 text-muted-foreground"
                      )}
                    >
                      {cl}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </StepSection>

        {/* ── Step 3: Stresses & Resources ──────────────────────────────── */}
        <StepSection num={3} title="Which stresses drive failures in your product? (select all that apply)">
          {STRESSES.map(s => (
            <CheckCard
              key={s.value} value={s.value}
              selected={state.stresses.includes(s.value)}
              onToggle={toggleStress}
              icon={s.icon} label={s.label} description={s.description}
            />
          ))}

          {/* Thermal-specific inputs */}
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

          {/* Resources — shown once at least one stress is picked */}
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

        {/* ── Recommendation ────────────────────────────────────────────── */}
        {canGenerate && recommendation ? (
          <div className={cn("rounded-xl border-2 overflow-hidden", recommendation.color)}>
            <div className={cn("px-5 py-4 text-white", recommendation.headerColor)}>
              <div className="flex items-center gap-2 mb-1">
                <recommendation.icon className="w-5 h-5" />
                <span className="text-xs font-mono uppercase tracking-widest opacity-80">Recommended Test Method</span>
              </div>
              <h2 className="text-lg font-bold">{recommendation.title}</h2>
              <p className="text-sm opacity-90 mt-0.5">{recommendation.subtitle}</p>
            </div>

            <div className="p-5 space-y-6">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Why this method</h3>
                <p className="text-sm text-foreground leading-relaxed">{recommendation.rationale}</p>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Test parameters</h3>
                <div className="space-y-2">
                  {recommendation.parameters.map((p, i) => (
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

              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Step-by-step protocol</h3>
                <ol className="space-y-2">
                  {recommendation.protocol.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="w-5 h-5 rounded-full bg-foreground/10 text-foreground text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-foreground leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-2">Consider instead if…</h3>
                <div className="space-y-2">
                  {recommendation.alternatives.map((a, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <span>
                        <span className="font-medium text-foreground">{a.method}</span>
                        <span className="text-muted-foreground"> — {a.when}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {recommendation.toolLink && (
                <div className="pt-2 border-t border-border">
                  <Link href={recommendation.toolLink.href}>
                    <Button className="w-full gap-2">
                      <LineChart className="w-4 h-4" />
                      Open {recommendation.toolLink.label}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : canGenerate ? (
          <div className="border border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
            No recommendation matched your inputs — try adjusting your goal or stress selection.
          </div>
        ) : (
          <div className="border border-dashed border-border rounded-xl p-6 text-center text-muted-foreground text-sm">
            Complete all three steps above to generate your test plan.
          </div>
        )}
      </div>
    </Layout>
  );
}
