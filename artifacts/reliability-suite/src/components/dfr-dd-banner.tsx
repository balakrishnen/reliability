import { Link } from "wouter";
import {
  ShieldAlert, GitFork, Sigma, TrendingDown,
  ArrowRight, Lightbulb, Search, Wrench,
  GitMerge, LineChart, Thermometer, LayoutGrid,
  Activity, Target, FlaskConical, CheckCircle2, Zap, Layers,
  BarChart3, TrendingUp, Shield, Wind, Package,
  Dices, Battery, Ruler, Calculator, Flame, Receipt, ListChecks,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StepTool {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface PhaseStep {
  num: string;
  label: string;
  color: string;
  labelColor: string;
  numBg: string;
  icon: React.ElementType;
  desc: string;
  tools: StepTool[];
  note?: string;
}

interface PhaseBannerProps {
  phaseLabel: string;
  title: string;
  tagline: string;
  steps: PhaseStep[];
  activeHref?: string;
}

function PhaseBanner({ phaseLabel, title, tagline, steps, activeHref }: PhaseBannerProps) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{phaseLabel}</p>
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
        </div>
        <p className="text-[11px] text-muted-foreground max-w-xs text-right hidden md:block leading-snug">{tagline}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <div key={step.num} className="flex gap-3">
              <div className={cn("rounded-lg border p-3 flex-1 space-y-2", step.color)}>
                <div className="flex items-center gap-2">
                  <span className={cn("w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0", step.numBg)}>
                    {step.num}
                  </span>
                  <span className={cn("text-xs font-bold leading-tight", step.labelColor)}>{step.label}</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">{step.desc}</p>
                {step.tools.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {step.tools.map(tool => {
                      const ToolIcon = tool.icon;
                      const isActive = activeHref === tool.href;
                      return (
                        <Link key={tool.href} href={tool.href}>
                          <span className={cn(
                            "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border transition-all cursor-pointer",
                            isActive
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background/80 border-border/60 hover:border-primary/40 hover:bg-background text-foreground"
                          )}>
                            <ToolIcon className="w-2.5 h-2.5" />
                            {tool.label}
                            {!isActive && <ArrowRight className="w-2 h-2 opacity-50" />}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
                {step.note && (
                  <p className="text-[10px] text-muted-foreground italic leading-snug pt-0.5">{step.note}</p>
                )}
              </div>
              {i < steps.length - 1 && (
                <div className="hidden md:flex items-center text-muted-foreground/40 shrink-0 mt-1">
                  <span className="text-lg font-light">+</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const PRODUCT_PLANNING_STEPS: PhaseStep[] = [
  {
    num: "1", label: "Define Requirements",
    color: "border-blue-300/60 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800/50",
    labelColor: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600 text-white",
    icon: Target,
    desc: "Translate customer needs into measurable reliability targets — MTBF, B10 life, and mission environment.",
    tools: [],
    note: "Use customer usage data & competitor benchmarks as inputs.",
  },
  {
    num: "2", label: "Model the System",
    color: "border-teal-300/60 bg-teal-50 dark:bg-teal-950/30 dark:border-teal-800/50",
    labelColor: "text-teal-700 dark:text-teal-300", numBg: "bg-teal-600 text-white",
    icon: GitMerge,
    desc: "Build a Reliability Block Diagram — model how subsystem reliabilities combine, define redundancy logic.",
    tools: [{ label: "RBD", href: "/rbd", icon: GitMerge }],
  },
  {
    num: "3", label: "Allocate & Simulate",
    color: "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800/50",
    labelColor: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600 text-white",
    icon: LineChart,
    desc: "Break system targets to component level; budget MTBF to subsystems and stress-test the model with Monte Carlo simulation.",
    tools: [
      { label: "Reliability Allocation", href: "/reliability-allocation", icon: Target },
      { label: "Monte Carlo", href: "/monte-carlo", icon: Dices },
    ],
    note: "Use Weibull Life Data Analysis (V&V phase) to validate allocation feasibility with historical data.",
  },
];

const DESIGN_DEV_STEPS: PhaseStep[] = [
  {
    num: "1", label: "Identify Failure Modes",
    color: "border-blue-300/60 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800/50",
    labelColor: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600 text-white",
    icon: Search,
    desc: "Discover failure modes early — in design, not in the customer's home.",
    tools: [
      { label: "FMEA", href: "/fmea", icon: ShieldAlert },
      { label: "Fault Tree Analysis", href: "/fta", icon: GitFork },
      { label: "HALT", href: "/halt", icon: Zap },
    ],
  },
  {
    num: "2", label: "Understand Failure Modes",
    color: "border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50",
    labelColor: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500 text-white",
    icon: Lightbulb,
    desc: "Physics of failure, root cause analysis, stress/strength dynamics, manufacturing tolerance stack-ups, and parts-count MTBF prediction.",
    tools: [
      { label: "Stress-Strength", href: "/stress-strength", icon: Sigma },
      { label: "S-N Curve", href: "/sn-analysis", icon: TrendingDown },
      { label: "Reliability Prediction", href: "/reliability-prediction", icon: BarChart3 },
      { label: "Tolerance Analysis", href: "/tolerance-analysis", icon: Ruler },
    ],
  },
  {
    num: "3", label: "Remove Failure Modes",
    color: "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800/50",
    labelColor: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600 text-white",
    icon: Wrench,
    desc: "Material selection, design guidelines, electrical/thermal derating, and engineering corrective actions.",
    tools: [
      { label: "Derating Analysis", href: "/derating", icon: Battery },
    ],
    note: "Corrective actions tracked in FRACAS (Field & Deployment phase).",
  },
];

const VV_STEPS: PhaseStep[] = [
  {
    num: "1", label: "Plan Tests",
    color: "border-blue-300/60 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800/50",
    labelColor: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600 text-white",
    icon: LayoutGrid,
    desc: "Choose test method, calculate sample size and test time, prioritize by risk score — before you commit hardware.",
    tools: [
      { label: "Test Planner", href: "/test-planner", icon: FlaskConical },
      { label: "Risk Matrix", href: "/risk-matrix", icon: LayoutGrid },
      { label: "Reliability Demo", href: "/reliability-demo", icon: FlaskConical },
      { label: "Sample Size", href: "/sample-size", icon: Calculator },
    ],
  },
  {
    num: "2", label: "Execute Tests",
    color: "border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50",
    labelColor: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500 text-white",
    icon: FlaskConical,
    desc: "Apply multi-environment stress (MEOST), run ALT to quantify field life, track reliability growth, and fit failure data to a Weibull distribution.",
    tools: [
      { label: "MEOST", href: "/meost", icon: Layers },
      { label: "ALT — Arrhenius", href: "/alt", icon: Thermometer },
      { label: "Reliability Growth", href: "/reliability-growth", icon: TrendingUp },
      { label: "Life Data Analysis", href: "/life-data", icon: LineChart },
    ],
  },
  {
    num: "3", label: "Demonstrate Compliance",
    color: "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800/50",
    labelColor: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600 text-white",
    icon: CheckCircle2,
    desc: "Statistically prove MTBF meets the Phase 1 requirement — time-terminated, binomial, or sequential test plan.",
    tools: [
      { label: "Reliability Demo", href: "/reliability-demo", icon: FlaskConical },
      { label: "ALT — Arrhenius", href: "/alt", icon: Thermometer },
    ],
  },
];

const FIELD_STEPS: PhaseStep[] = [
  {
    num: "1", label: "Report",
    color: "border-blue-300/60 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800/50",
    labelColor: "text-blue-700 dark:text-blue-300", numBg: "bg-blue-600 text-white",
    icon: Activity,
    desc: "Capture every field failure systematically: symptom, conditions, timing, and cost impact.",
    tools: [{ label: "FRACAS", href: "/fracas", icon: Activity }],
  },
  {
    num: "2", label: "Analyze",
    color: "border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50",
    labelColor: "text-amber-700 dark:text-amber-300", numBg: "bg-amber-500 text-white",
    icon: Lightbulb,
    desc: "Root cause analysis, fleet MTTR/MTBF trending, repairable-system MCF growth, and availability impact across the installed base.",
    tools: [
      { label: "Maintainability", href: "/maintainability", icon: Wrench },
      { label: "Warranty MCF", href: "/warranty-mcf", icon: Receipt },
    ],
  },
  {
    num: "3", label: "Correct & Prevent",
    color: "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800/50",
    labelColor: "text-emerald-700 dark:text-emerald-300", numBg: "bg-emerald-600 text-white",
    icon: CheckCircle2,
    desc: "Implement corrective actions, close the FRACAS loop, build an RCM-based maintenance program, and feed lessons learned back into the next FMEA.",
    tools: [
      { label: "FRACAS", href: "/fracas", icon: Activity },
      { label: "RCM", href: "/rcm", icon: ListChecks },
    ],
    note: "Lessons feed back into Product Planning for the next product generation.",
  },
];

export function ProductPlanningBanner({ activeHref }: { activeHref?: string }) {
  return (
    <PhaseBanner
      phaseLabel="DfR · Phase 1"
      title="Product Planning Workflow"
      tagline="Set targets first — reliability cannot be tested in later."
      steps={PRODUCT_PLANNING_STEPS}
      activeHref={activeHref}
    />
  );
}

export function DfrDdBanner({ activeHref }: { activeHref?: string }) {
  return (
    <PhaseBanner
      phaseLabel="DfR · Phase 2"
      title="Design Development Workflow"
      tagline="Most cost-effective to remove failure modes here — not in V&V or production."
      steps={DESIGN_DEV_STEPS}
      activeHref={activeHref}
    />
  );
}

export function VVBanner({ activeHref }: { activeHref?: string }) {
  return (
    <PhaseBanner
      phaseLabel="DfR · Phase 3"
      title="Verification & Validation Workflow"
      tagline="Stress to failure — then project life at use conditions."
      steps={VV_STEPS}
      activeHref={activeHref}
    />
  );
}

export function FieldBanner({ activeHref }: { activeHref?: string }) {
  return (
    <PhaseBanner
      phaseLabel="DfR · Phase 5"
      title="Field & Deployment Workflow"
      tagline="Closed-loop feedback drives the next generation's reliability."
      steps={FIELD_STEPS}
      activeHref={activeHref}
    />
  );
}

const PRODUCTION_SCREENING_STEPS: PhaseStep[] = [
  {
    num: "1", label: "Design the Screen",
    color: "border-sky-300/60 bg-sky-50 dark:bg-sky-950/30 dark:border-sky-800/50",
    labelColor: "text-sky-700 dark:text-sky-300", numBg: "bg-sky-600 text-white",
    icon: Shield,
    desc: "Choose HASS, ESS, or Burn-in based on your HALT data and available equipment. Calculate stress levels, cycle count, and cost-optimal burn-in time.",
    tools: [
      { label: "Screening Planner", href: "/production-screening", icon: Shield },
      { label: "Burn-in Optimizer", href: "/burn-in", icon: Flame },
    ],
  },
  {
    num: "2", label: "Screen 100% of Units",
    color: "border-sky-200/60 bg-sky-50/50 dark:bg-sky-950/20 dark:border-sky-800/40",
    labelColor: "text-sky-700 dark:text-sky-300", numBg: "bg-sky-500 text-white",
    icon: Wind,
    desc: "Apply thermal cycling, vibration, or combined stress to every unit off the production line before shipment.",
    tools: [],
    note: "Every unit, every build — not sampling. Screening is 100% or it isn't screening.",
  },
  {
    num: "3", label: "Monitor & Optimise",
    color: "border-sky-200/60 bg-sky-50/30 dark:bg-sky-950/10 dark:border-sky-800/30",
    labelColor: "text-sky-700 dark:text-sky-300", numBg: "bg-sky-500 text-white",
    icon: Package,
    desc: "Track defects per unit (DPU) weekly. Adjust screen levels and duration based on yield trends — tighten if escapes occur, relax if zero DPU sustained.",
    tools: [],
    note: "Goal: drive infant mortality in the field to < 0.1% at 90 days.",
  },
];

export function ProductionScreeningBanner({ activeHref }: { activeHref?: string }) {
  return (
    <PhaseBanner
      phaseLabel="DfR · Phase 4 — Production Screening"
      title="Production Screening Workflow"
      tagline="Catch latent defects before they reach the customer — HASS · ESS · Burn-in."
      steps={PRODUCTION_SCREENING_STEPS}
      activeHref={activeHref}
    />
  );
}

export { PRODUCT_PLANNING_STEPS, DESIGN_DEV_STEPS, VV_STEPS, FIELD_STEPS, PRODUCTION_SCREENING_STEPS };
