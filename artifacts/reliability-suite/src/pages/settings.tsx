import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2, Clock, Sparkles, ChevronDown, ChevronRight, ChevronUp,
  Moon, Sun, Info, Database, Server, Globe, Cpu, GitBranch,
  Shield, AlertTriangle, Eye, Lock, Activity, Users, BookOpen,
  Zap, ArrowRight, ArrowDown, Network, Bot, Brain, Layers,
  FlaskConical, FileText, RefreshCw, Code2, Copy, Check,
  Upload, Trash2, ToggleLeft, ToggleRight, X, Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "@/hooks/useTheme";

type Status = "done" | "planned" | "in-progress";

interface Requirement {
  title: string;
  description: string;
  status: Status;
}

interface Module {
  name: string;
  phase: 1 | 2;
  inspiration?: string;
  requirements: Requirement[];
}

const MODULES: Module[] = [
  {
    name: "Life Data Analysis",
    phase: 1,
    inspiration: "Weibull++",
    requirements: [
      { title: "Weibull, Lognormal & Exponential distribution fitting", description: "Three industry-standard distributions selectable per dataset", status: "done" },
      { title: "MLE parameter estimation", description: "Maximum Likelihood Estimation for β, η, σ, μ, λ parameters", status: "done" },
      { title: "Reliability curve R(t)", description: "Interactive reliability vs. time chart with hover tooltips", status: "done" },
      { title: "Failure rate curve h(t)", description: "Hazard function plot showing wear-in, random, and wear-out phases", status: "done" },
      { title: "PDF curve f(t)", description: "Probability density function visualization", status: "done" },
      { title: "Probability plot with fitted regression line", description: "Linearized probability plot with least-squares fit overlay", status: "done" },
      { title: "B-Life table", description: "B1 / B5 / B10 / B20 / B50 / B90 life values in hours", status: "done" },
      { title: "Suspended (censored) data support", description: "Mark individual data points as suspensions", status: "done" },
    ],
  },
  {
    name: "Reliability Block Diagrams",
    phase: 1,
    inspiration: "BlockSim",
    requirements: [
      { title: "SVG auto-layout block diagram", description: "Visual diagram with color-coded blocks by reliability level", status: "done" },
      { title: "Series & parallel block configurations", description: "Redundancy types modeled with automatic branch grouping", status: "done" },
      { title: "System reliability calculation", description: "Exact system R and MTTF computed from block parameters", status: "done" },
      { title: "R(t) system reliability curve", description: "System-level reliability over time chart", status: "done" },
      { title: "Birnbaum importance measures", description: "Ranked importance table with bar chart visualization", status: "done" },
      { title: "Block editor", description: "Add, edit, and delete blocks with inline parameter inputs", status: "done" },
    ],
  },
  {
    name: "FMEA",
    phase: 1,
    inspiration: "XFMEA",
    requirements: [
      { title: "Multi-column failure mode worksheet", description: "Function, failure mode, effect, cause, controls, and action columns", status: "done" },
      { title: "RPN calculation", description: "Severity × Occurrence × Detection scoring with validation", status: "done" },
      { title: "10×10 risk matrix", description: "S×O grid with failure modes plotted as colored dots", status: "done" },
      { title: "RPN Pareto chart", description: "Sorted bar chart with before/after action comparison", status: "done" },
      { title: "KPI dashboard bar", description: "Total modes / Critical / High / Average RPN at a glance", status: "done" },
    ],
  },
  {
    name: "FRACAS",
    phase: 1,
    inspiration: "FRACAS",
    requirements: [
      { title: "Failure report lifecycle", description: "Open → Investigating → Corrective Action → Closed workflow", status: "done" },
      { title: "KPI dashboard", description: "Open / In-Progress / Closed counts and closure rate", status: "done" },
      { title: "Status & severity donut charts", description: "Custom SVG donut charts with legend breakdown", status: "done" },
      { title: "Reports by system bar chart", description: "Failure count per system horizontal bar chart", status: "done" },
      { title: "Filter by status", description: "Quick-filter tabs across all report statuses", status: "done" },
      { title: "Detailed report view", description: "Full report detail page with timeline and action tracking", status: "done" },
    ],
  },
  {
    name: "FTA — Fault Tree Analysis",
    phase: 1,
    requirements: [
      { title: "Top event probability calculation", description: "Boolean cut-set reduction with AND/OR gate support", status: "done" },
      { title: "Birnbaum importance per basic event", description: "Ranked importance table showing each event's contribution to top-event probability", status: "done" },
      { title: "Interactive parameter inputs", description: "Named basic events with individual failure probability inputs", status: "done" },
    ],
  },
  {
    name: "S-N Curve (Fatigue)",
    phase: 1,
    requirements: [
      { title: "Wöhler S-N log-log chart", description: "Stress amplitude vs. cycles to failure plot with fitted curve overlay", status: "done" },
      { title: "MaxLikeFull fitting via pylife", description: "Bosch Research pylife MLE fitting with fracture / run-out data support", status: "done" },
      { title: "Endurance limit & slope parameters", description: "Extracted Sd, ND, k with confidence region shading", status: "done" },
    ],
  },
  {
    name: "Stress-Strength Analysis",
    phase: 1,
    requirements: [
      { title: "Failure probability calculation", description: "Numerical integration of P(Stress > Strength) for Normal and Lognormal distributions", status: "done" },
      { title: "Interference area chart", description: "Recharts AreaChart with gradient fills (amber = stress, emerald = strength) and dashed interference lines", status: "done" },
      { title: "Safety margin and reliability output", description: "z-score, safety margin, and resulting reliability at a glance", status: "done" },
    ],
  },
  {
    name: "ALT — Accelerated Life Testing",
    phase: 1,
    requirements: [
      { title: "Arrhenius & Inverse Power Law models", description: "Model selector with Eₐ (Arrhenius) or power-law n (IPL) parameter input", status: "done" },
      { title: "Acceleration factor & projected MTBF", description: "AF, test-to-use ratio, projected field MTBF with 90% chi-squared confidence bounds", status: "done" },
      { title: "AF vs. stress curve", description: "Recharts LineChart showing acceleration factor across the stress range with test/use reference lines", status: "done" },
      { title: "IPL presets", description: "One-click presets for vibration (n≈4) and voltage (n≈9)", status: "done" },
    ],
  },
  {
    name: "HALT — Highly Accelerated Life Testing",
    phase: 1,
    requirements: [
      { title: "Step-stress test builder", description: "Structured step-stress test log: temperature steps, vibration steps, combined stress", status: "done" },
      { title: "Failure capture form", description: "Per-step failure logging with component, symptom, and corrective action fields", status: "done" },
      { title: "Client-side only (no DB)", description: "Session-based tool — no data persistence required for this exploratory test type", status: "done" },
    ],
  },
  {
    name: "MEOST — Multi-Environment Over Stress Testing",
    phase: 1,
    requirements: [
      { title: "Multi-axis stress matrix", description: "Temperature, vibration, humidity, voltage combined stress entry table", status: "done" },
      { title: "Failure mode capture per stress combination", description: "Per-cell failure logging with severity and corrective action tracking", status: "done" },
      { title: "Client-side only (no DB)", description: "Session-based tool for design-phase stress exploration", status: "done" },
    ],
  },
  {
    name: "Reliability Prediction",
    phase: 1,
    requirements: [
      { title: "Parts-count MTBF prediction", description: "MIL-HDBK-217 style parts-count method with category, quality, and environment factors", status: "done" },
      { title: "Part category & factor tables", description: "Server-side factor tables via GET /calc/reliability-prediction/categories", status: "done" },
      { title: "System MTBF and failure rate output", description: "Aggregated system λ and MTBF from all entered parts", status: "done" },
    ],
  },
  {
    name: "Reliability Growth (Crow-AMSAA)",
    phase: 1,
    requirements: [
      { title: "MLE β & λ estimation", description: "Crow-AMSAA power law MLE from cumulative failure data", status: "done" },
      { title: "MTBF instantaneous & projection", description: "Current instantaneous MTBF and projected MTBF at a future test time or failure count", status: "done" },
      { title: "Cumulative failures vs. time chart", description: "Recharts LineChart with actual data points and fitted growth curve", status: "done" },
    ],
  },
  {
    name: "Reliability Demo",
    phase: 1,
    requirements: [
      { title: "Time-terminated test planning (χ²)", description: "Required test time for zero-failure demonstration at confidence level C", status: "done" },
      { title: "Binomial sample size calculation", description: "Sample size for success-run testing at given confidence and reliability target", status: "done" },
      { title: "Sequential SPRT boundaries", description: "Accept/reject/continue decision boundaries for sequential probability ratio test", status: "done" },
    ],
  },
  {
    name: "Risk Matrix",
    phase: 1,
    requirements: [
      { title: "5×5 severity × likelihood grid", description: "Color-coded risk matrix (green / amber / red) with interactive cell highlighting", status: "done" },
      { title: "Risk item management", description: "Add and track risk items plotted as dots on the matrix with label and description", status: "done" },
    ],
  },
  {
    name: "Maintainability",
    phase: 1,
    requirements: [
      { title: "System MTBF, MTTR & availability", description: "Aggregated system metrics from per-component failure rates and repair times", status: "done" },
      { title: "Component contribution bar chart", description: "Recharts BarChart with 3-tab view: failure contribution %, MTBF, and availability %", status: "done" },
      { title: "Inherent availability", description: "Ai = MTBF / (MTBF + MTTR) with per-component breakdown table", status: "done" },
    ],
  },
  {
    name: "ReliAgent — AI Orchestrator",
    phase: 2,
    requirements: [
      { title: "Single-entry-point AI assistant", description: "One chat interface per project — engineer talks to ReliAgent, which internally coordinates Discovery, Analysis, and Resolution specialists", status: "done" },
      { title: "Orchestrator with embedded specialists", description: "Single Claude API call with all specialist knowledge in the system prompt — no multi-call latency. Response includes <agents> attribution tag parsed into colored badges", status: "done" },
      { title: "Project-specific domain experts", description: "Auto-extracts unique systems from FMEA/FRACAS data and adds them as domain experts (e.g., domain:Motor, domain:Pump) — adapts per project", status: "done" },
      { title: "Live project context injection", description: "Pulls FMEA failure modes, FRACAS reports, life data results, and RBD system reliability into every conversation as structured markdown context", status: "done" },
      { title: "Replit-style chat UX", description: "Most recent conversation shown on open, earlier exchanges collapse to preview, conversation list overlay, inline title editing, auto-title from first message", status: "done" },
      { title: "Smart scroll during streaming", description: "Auto-scrolls only when user is within 120px of bottom; 'New content below' pill appears if user scrolls up to read mid-stream", status: "done" },
      { title: "SSE streaming with status events", description: "Server-Sent Events: status → content tokens → title_update → done. Client uses fetch + ReadableStream (not EventSource)", status: "done" },
    ],
  },
  {
    name: "Natural Language Query",
    phase: 2,
    requirements: [
      { title: "Plain-English reliability queries", description: "Ask questions about life data, FMEA, and FRACAS in natural language — handled by ReliAgent", status: "done" },
      { title: "Query-to-insight conversion", description: "ReliAgent interprets project data and surfaces quantitative insights (Weibull β, RPN rankings, corrective action status)", status: "done" },
    ],
  },
  {
    name: "Root Cause Analysis AI",
    phase: 2,
    requirements: [
      { title: "Automated RCA from FRACAS patterns", description: "ReliAgent Resolution specialist identifies recurring root causes across failure reports", status: "done" },
      { title: "Corrective action drafting", description: "ReliAgent drafts corrective actions anchored to root cause — material change, geometry, process parameter, supplier qualification", status: "done" },
    ],
  },
  {
    name: "AI Failure Mode Suggestions",
    phase: 2,
    requirements: [
      { title: "LLM-powered FMEA guidance", description: "ReliAgent Discovery specialist surfaces FMEA coverage gaps and suggests unmitigated failure modes", status: "done" },
      { title: "Historical pattern matching", description: "ReliAgent cross-references FRACAS history to flag failure modes with field precedent", status: "done" },
    ],
  },
  {
    name: "Auto Distribution Selection",
    phase: 2,
    requirements: [
      { title: "AI best-fit recommendation", description: "ReliAgent Analysis specialist recommends the best distribution and explains the physical meaning of β, η, σ parameters", status: "done" },
      { title: "Goodness-of-fit interpretation", description: "Agent explains AIC/BIC scores and data quality warnings (n < 6, β < 0.5, β > 4) in plain language", status: "done" },
    ],
  },
  {
    name: "Predictive Maintenance Alerts",
    phase: 2,
    requirements: [
      { title: "AI-predicted failure windows", description: "Derive maintenance schedules from B-life values and usage data", status: "planned" },
      { title: "Alert notification system", description: "Push alerts when components approach predicted failure thresholds", status: "planned" },
    ],
  },
  {
    name: "AI Report Generation",
    phase: 2,
    requirements: [
      { title: "Auto-generate reliability reports", description: "Export PDF reports with AI-written executive summaries", status: "planned" },
      { title: "Compliance-ready formatting", description: "MIL-STD and IEC 60812 compatible report templates", status: "planned" },
    ],
  },
  {
    name: "Anomaly Detection",
    phase: 2,
    requirements: [
      { title: "Life data outlier flagging", description: "Detect and highlight statistical anomalies in failure datasets", status: "planned" },
      { title: "FRACAS pattern anomalies", description: "Flag unusual spikes or clusters in failure report submissions", status: "planned" },
    ],
  },
  {
    name: "Smart RPN Prioritization",
    phase: 2,
    requirements: [
      { title: "AI-weighted criticality scoring", description: "Context-aware RPN adjustments beyond the standard formula", status: "planned" },
      { title: "Prioritization recommendations", description: "Ranked action list with AI reasoning for each suggestion", status: "planned" },
    ],
  },
  {
    name: "Automated FMEA Seeding",
    phase: 2,
    requirements: [
      { title: "Generate worksheets from descriptions", description: "Create an initial FMEA from a system description using AI", status: "planned" },
      { title: "Component library integration", description: "Pre-populated failure mode libraries for common component types", status: "planned" },
    ],
  },
];

const STATUS_CONFIG: Record<Status, { label: string; color: string; icon: React.ReactNode }> = {
  done: {
    label: "Done",
    color: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20",
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />,
  },
  "in-progress": {
    label: "In Progress",
    color: "text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/20",
    icon: <Clock className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />,
  },
  planned: {
    label: "Planned",
    color: "text-blue-500 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/20",
    icon: <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />,
  },
};

function ModuleCard({ mod }: { mod: Module }) {
  const [open, setOpen] = useState(true);
  const done = mod.requirements.filter(r => r.status === "done").length;
  const total = mod.requirements.length;
  const pct = Math.round((done / total) * 100);
  const isPhase2 = mod.phase === 2;

  return (
    <div className={cn(
      "rounded-xl border shadow-sm overflow-hidden",
      isPhase2
        ? "border-blue-200 bg-blue-50/50 dark:border-blue-500/20 dark:bg-blue-500/5"
        : "border-border bg-card"
    )}>
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-secondary/50 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3 min-w-0">
          {isPhase2
            ? <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
            : <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
          <span className="font-semibold text-sm truncate">{mod.name}</span>
          {mod.inspiration && (
            <span className="text-xs font-mono text-muted-foreground hidden sm:inline">({mod.inspiration})</span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {!isPhase2 && (
            <div className="flex items-center gap-2">
              <div className="w-24 h-1.5 rounded-full bg-secondary overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs font-mono text-muted-foreground w-10 text-right">{done}/{total}</span>
            </div>
          )}
          {isPhase2 && (
            <Badge variant="outline" className="text-xs text-blue-600 border-blue-300 bg-blue-50 dark:text-blue-400 dark:border-blue-500/30 dark:bg-blue-500/10">Phase 2</Badge>
          )}
          {open
            ? <ChevronDown className="w-4 h-4 text-muted-foreground" />
            : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-border/60 divide-y divide-border/40">
          {mod.requirements.map((req, i) => {
            const cfg = STATUS_CONFIG[req.status];
            return (
              <div key={i} className="flex items-start gap-3 px-5 py-3 hover:bg-secondary/30 transition-colors">
                <div className="mt-0.5">{cfg.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">{req.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{req.description}</p>
                </div>
                <Badge className={cn("text-xs border shrink-0 mt-0.5", cfg.color)}>{cfg.label}</Badge>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RoadmapTab() {
  const phase1 = MODULES.filter(m => m.phase === 1);
  const phase2 = MODULES.filter(m => m.phase === 2);

  const totalDone = MODULES.flatMap(m => m.requirements).filter(r => r.status === "done").length;
  const totalReqs = MODULES.flatMap(m => m.requirements).length;
  const phase1Done = phase1.flatMap(m => m.requirements).filter(r => r.status === "done").length;
  const phase1Total = phase1.flatMap(m => m.requirements).length;
  const phase2Total = phase2.flatMap(m => m.requirements).length;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 shadow-sm">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Total Requirements</p>
          <p className="text-3xl font-bold mt-1 font-mono">{totalReqs}</p>
        </Card>
        <Card className="p-4 shadow-sm border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Phase 1 Delivered</p>
          <p className="text-3xl font-bold mt-1 font-mono text-emerald-600 dark:text-emerald-400">{phase1Done}</p>
          <div className="w-full h-1 rounded-full bg-secondary mt-2 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((phase1Done / phase1Total) * 100)}%` }} />
          </div>
        </Card>
        <Card className="p-4 shadow-sm border-blue-200 bg-blue-50/50 dark:border-blue-500/20 dark:bg-blue-500/5">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Phase 2 Planned</p>
          <p className="text-3xl font-bold mt-1 font-mono text-blue-600 dark:text-blue-400">{phase2Total}</p>
        </Card>
        <Card className="p-4 shadow-sm">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Overall Progress</p>
          <p className="text-3xl font-bold mt-1 font-mono">{Math.round((totalDone / totalReqs) * 100)}%</p>
          <div className="w-full h-1 rounded-full bg-secondary mt-2 overflow-hidden">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((totalDone / totalReqs) * 100)}%` }} />
          </div>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-emerald-200 dark:bg-emerald-500/20" />
          <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Phase 1 — Core Modules</span>
          <div className="h-px flex-1 bg-emerald-200 dark:bg-emerald-500/20" />
        </div>
        <div className="space-y-3">
          {phase1.map(mod => <ModuleCard key={mod.name} mod={mod} />)}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-blue-200 dark:bg-blue-500/20" />
          <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Phase 2 — AI Agentic Features</span>
          <div className="h-px flex-1 bg-blue-200 dark:bg-blue-500/20" />
        </div>
        <div className="space-y-3">
          {phase2.map(mod => <ModuleCard key={mod.name} mod={mod} />)}
        </div>
      </div>
    </div>
  );
}

function AppSettingsTab() {
  const { isDark, toggle } = useTheme();

  return (
    <div className="space-y-6 max-w-2xl">
      <Card className="p-6 shadow-sm">
        <h3 className="font-semibold text-base mb-1">Appearance</h3>
        <p className="text-sm text-muted-foreground mb-5">Customize how ReliaSuite looks on your device.</p>

        <div className="flex items-center justify-between py-4 border-b border-border/60">
          <div className="flex items-center gap-3">
            {isDark
              ? <Moon className="w-5 h-5 text-blue-500" />
              : <Sun className="w-5 h-5 text-amber-500" />}
            <div>
              <p className="text-sm font-medium">Dark Mode</p>
              <p className="text-xs text-muted-foreground mt-0.5">Switch between light and dark interface</p>
            </div>
          </div>
          <Switch checked={isDark} onCheckedChange={toggle} />
        </div>

        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <Info className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Current Theme</p>
              <p className="text-xs text-muted-foreground mt-0.5">{isDark ? "Dark — navy & blue engineering palette" : "Light — white & blue branding"}</p>
            </div>
          </div>
          <Badge variant="outline" className="font-mono text-xs">{isDark ? "dark" : "light"}</Badge>
        </div>
      </Card>

      <Card className="p-6 shadow-sm">
        <h3 className="font-semibold text-base mb-1">Application</h3>
        <p className="text-sm text-muted-foreground mb-5">Version and build information.</p>

        <div className="space-y-3 font-mono text-sm">
          {[
            { label: "Version", value: "1.0.0-beta" },
            { label: "Build", value: "Phase 1 + ReliAgent Live" },
            { label: "Core Tools", value: "Life Data · RBD · FMEA · FRACAS · FTA · ALT · HALT · MEOST" },
            { label: "Calc Tools", value: "Reliability Prediction · Growth · Demo · Stress-Strength · S-N Curve · Maintainability" },
            { label: "AI", value: "ReliAgent Orchestrator (Claude)" },
            { label: "Standard", value: "MIL-STD-1629A · IEC 60812 · MIL-HDBK-217" },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground text-xs uppercase tracking-wider">{label}</span>
              <span className="text-xs font-medium">{value}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function ArchBox({ icon, title, subtitle, pills, color }: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  pills?: string[];
  color: string;
}) {
  return (
    <div className={cn("rounded-xl border-2 p-4 shadow-sm", color)}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="font-bold text-sm">{title}</span>
      </div>
      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{subtitle}</p>
      {pills && (
        <div className="flex flex-wrap gap-1.5">
          {pills.map(p => (
            <span key={p} className="text-[10px] font-mono bg-background/60 border border-border/60 rounded px-2 py-0.5">{p}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function FlowArrow({ label, vertical }: { label?: string; vertical?: boolean }) {
  return (
    <div className={cn("flex items-center justify-center gap-1 text-muted-foreground", vertical ? "flex-col py-1" : "flex-row px-1")}>
      {label && <span className="text-[10px] font-mono text-muted-foreground">{label}</span>}
      {vertical
        ? <ArrowDown className="w-4 h-4 text-muted-foreground/50" />
        : <ArrowRight className="w-4 h-4 text-muted-foreground/50" />}
    </div>
  );
}

function ArchitectureTab() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold mb-1">Full-Stack Web Architecture</h2>
        <p className="text-sm text-muted-foreground">ReliaSuite SaaS — layered service architecture from browser to database.</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Presentation Layer</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <ArchBox
          icon={<Globe className="w-5 h-5 text-sky-500" />}
          title="React + Vite Frontend"
          subtitle="Single-page application served from the browser. Wouter routing, React Query for data fetching, Recharts for all reliability charts. Dark/light mode via CSS variables."
          pills={["React 18", "Vite", "TypeScript", "Wouter", "React Query", "Recharts", "Tailwind CSS", "shadcn/ui"]}
          color="border-sky-200 bg-sky-50/40 dark:border-sky-500/20 dark:bg-sky-500/5"
        />

        <FlowArrow label="REST API / JSON" vertical />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">API Layer</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <ArchBox
          icon={<Server className="w-5 h-5 text-blue-500" />}
          title="Express API Server"
          subtitle="Node.js REST API server. Mounts all routes under /api. Validates requests with Zod, enforces CORS, and coordinates between the database and the Python compute engine. Hosts ReliAgent AI orchestration via Anthropic Claude with SSE streaming."
          pills={["Express 5", "TypeScript", "Zod", "Drizzle ORM", "ReliAgent", "Anthropic Claude", "Port 8080"]}
          color="border-blue-200 bg-blue-50/40 dark:border-blue-500/20 dark:bg-blue-500/5"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
          <FlowArrow label="SQL queries" vertical />
          <FlowArrow label="HTTP / JSON" vertical />
        </div>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Data & Compute Layer</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ArchBox
            icon={<Database className="w-5 h-5 text-emerald-500" />}
            title="PostgreSQL Database"
            subtitle="Primary data store for all project data, FMEA studies, FRACAS reports, life datasets, and RBD models. Drizzle ORM for schema management and type-safe queries."
            pills={["PostgreSQL 16", "Drizzle ORM", "drizzle-zod", "Replit Managed"]}
            color="border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5"
          />
          <ArchBox
            icon={<Cpu className="w-5 h-5 text-amber-500" />}
            title="Python Compute Engine"
            subtitle="FastAPI service for computationally intensive reliability mathematics. Weibull MLE with censored data support, S-N curve fitting via pylife (Bosch Research), load-strength interference calculations."
            pills={["FastAPI", "pylife 2.2.1", "scipy", "numpy", "pandas", "Port 8000"]}
            color="border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5"
          />
        </div>

        <FlowArrow label="Tool calls / HTTP" vertical />

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">External Services (Phase 2)</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ArchBox
            icon={<Brain className="w-5 h-5 text-blue-500" />}
            title="LLM Providers"
            subtitle="Claude (Anthropic), GPT-4 (OpenAI), or Gemini Pro. Accessed through Replit AI Integration proxy — no key management required."
            pills={["Anthropic Claude", "OpenAI GPT-4", "Replit AI Proxy"]}
            color="border-blue-200 bg-blue-50/40 dark:border-blue-500/20 dark:bg-blue-500/5"
          />
          <ArchBox
            icon={<Network className="w-5 h-5 text-slate-500" />}
            title="OpenClaw (Enterprise)"
            subtitle="Self-hosted agent runtime for enterprise customers who need Slack/Teams integration and on-premise data control. Connects via ReliaSuite skill package."
            pills={["OpenClaw Skill", "Webhook Bridge", "Slack", "Teams"]}
            color="border-slate-200 bg-slate-50/40 dark:border-slate-500/20 dark:bg-slate-500/5"
          />
          <ArchBox
            icon={<GitBranch className="w-5 h-5 text-amber-500" />}
            title="Event Sources"
            subtitle="Webhooks from field data systems, design change notifications, and manufacturing test results that trigger the ReliAgent background monitoring loop."
            pills={["Webhooks", "Field Data", "Design Changes", "Test Results"]}
            color="border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5"
          />
        </div>
      </div>

      <Card className="p-5 border-border/60">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-muted-foreground" />
          Request Flow — Example: Weibull Fit
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {[
            "Engineer uploads failure data",
            "React POSTs to /api/life-data/:id/compute",
            "Express validates with Zod",
            "Calls py-engine /compute/weibull-mle",
            "scipy fits Weibull MLE",
            "Results stored in PostgreSQL",
            "React Query refreshes charts",
            "R(t), h(t), PDF rendered in Recharts"
          ].map((step, i, arr) => (
            <span key={i} className="flex items-center gap-2">
              <span className="bg-secondary border border-border/60 rounded px-2 py-1 leading-snug">{step}</span>
              {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground/40 shrink-0" />}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

interface MissionAgent {
  number: string;
  mission: string;
  tagline: string;
  icon: React.ReactNode;
  color: string;
  headerColor: string;
  cognitiveGoal: string;
  approach: string[];
  drawsFrom: string[];
  escalates: string;
}

const MISSION_AGENTS: MissionAgent[] = [
  {
    number: "01",
    mission: "Identifying Failure Modes",
    tagline: "Discovery Agent",
    icon: <Eye className="w-6 h-6" />,
    color: "border-amber-300 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/5",
    headerColor: "bg-amber-500",
    cognitiveGoal: "Proactively surface every credible failure mode before it manifests in the field — across design, production, and product history.",
    approach: [
      "Continuously monitors all data streams: FRACAS reports, field returns, design changes, HALT anomaly logs, and production screening results.",
      "Cross-references known failure mode databases and standards libraries (MIL-STD-1629A, IEC 60812, AIAG-VDA) to identify gaps in the current FMEA coverage.",
      "Clusters similar failure signatures across products and programs to surface systemic risks that no single engineer sees in isolation.",
      "Asks probing questions in natural language: 'Has the bearing lubrication degradation mode been considered for the high-temperature variant?'",
    ],
    drawsFrom: [
      "FMEA worksheets", "FRACAS field reports", "HALT / MEOST anomaly data",
      "Production screening results", "Standards libraries", "Historical product data",
    ],
    escalates: "Escalates when a newly discovered failure mode has Severity ≥ 8 and no existing mitigation, or when a failure pattern matches a previous recall signature.",
  },
  {
    number: "02",
    mission: "Understanding Failure Modes",
    tagline: "Analysis Agent",
    icon: <Brain className="w-6 h-6" />,
    color: "border-blue-300 bg-blue-50/60 dark:border-blue-500/30 dark:bg-blue-500/5",
    headerColor: "bg-blue-600",
    cognitiveGoal: "Quantify every identified failure mode — its probability, physics, timing, and system impact — so engineers can make confident, data-backed decisions.",
    approach: [
      "Selects and fits the most appropriate statistical distribution to failure data (Weibull, Lognormal, Exponential) using AIC/BIC, and explains the physical meaning of each parameter in plain language.",
      "Runs physics-of-failure analysis: determines whether a failure is dominated by fatigue, corrosion, dielectric breakdown, or wear — and models the dominant mechanism.",
      "Builds and evaluates the reliability block diagram to compute system-level R(t), MTTF, and Birnbaum importance, showing which blocks drive the most system risk.",
      "Designs and evaluates accelerated life tests (ALT/HALT) — calculates acceleration factors, required sample sizes, and projects field life from test conditions.",
      "Maintains a model confidence register: tracks how well each prediction matches actual field performance and adjusts its recommendations accordingly.",
    ],
    drawsFrom: [
      "Life data (failure times)", "RBD system models", "ALT / HALT test data",
      "S-N fatigue curves", "Stress-strength interference", "Reliability growth data",
    ],
    escalates: "Escalates when confidence bounds are too wide for a decision (insufficient data), when physics-of-failure cross-check contradicts the statistical model, or when B10 life is < 80% of target.",
  },
  {
    number: "03",
    mission: "Removing Failure Modes",
    tagline: "Resolution Agent",
    icon: <CheckCircle2 className="w-6 h-6" />,
    color: "border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/5",
    headerColor: "bg-emerald-600",
    cognitiveGoal: "Drive every identified and understood failure mode to permanent elimination — through corrective action, design change, test verification, and closure confirmation.",
    approach: [
      "Drafts corrective action plans anchored to the specific root cause: material change, geometry revision, process parameter tightening, or supplier qualification.",
      "Updates FMEA occurrence and detection scores when corrective actions are implemented, recalculates RPN, and tracks before/after risk reduction across the program.",
      "Designs verification test plans that specifically target the removed failure mode — specifying sample size, test duration, acceptance criteria, and the reliability demonstration method (binomial, time-terminated, SPRT).",
      "Tracks closure effectiveness: monitors post-correction field data to confirm the failure mode is no longer recurring, and flags recurrence within 6 months as an open item.",
      "Generates design-out reports for design review, audit submissions, and regulatory bodies — tracing the complete chain from detection through root cause to verified closure.",
    ],
    drawsFrom: [
      "FRACAS corrective actions", "FMEA S/O/D scores", "Reliability demo calculations",
      "Post-correction field data", "Reliability growth tracking", "Design review records",
    ],
    escalates: "Escalates when a corrective action has been open > 30 days with no owner, when a verified closed failure mode recurs in field data, or when closure requires a design change that affects safety-critical interfaces.",
  },
];

function MissionAgentCard({ agent }: { agent: MissionAgent }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={cn("rounded-xl border-2 overflow-hidden shadow-sm", agent.color)}>
      <button
        className="w-full text-left hover:opacity-90 transition-opacity"
        onClick={() => setOpen(o => !o)}
      >
        <div className={cn("px-5 py-4 text-white", agent.headerColor)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-black text-3xl font-mono opacity-40">{agent.number}</span>
              <div>
                <p className="font-bold text-lg leading-tight">{agent.mission}</p>
                <p className="text-sm opacity-80 font-mono mt-0.5">{agent.tagline}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="opacity-60">{agent.icon}</div>
              {open
                ? <ChevronDown className="w-4 h-4 opacity-60" />
                : <ChevronRight className="w-4 h-4 opacity-60" />}
            </div>
          </div>
          <p className="text-sm opacity-90 mt-3 leading-relaxed font-medium">{agent.cognitiveGoal}</p>
        </div>
      </button>

      {open && (
        <div className="p-5 space-y-5">
          <div>
            <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground mb-3">Cognitive Approach</p>
            <ul className="space-y-2">
              {agent.approach.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="text-[10px] font-mono font-bold text-muted-foreground mt-1 shrink-0 w-4">{i + 1}.</span>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground mb-2">Draws From</p>
              <div className="flex flex-wrap gap-1.5">
                {agent.drawsFrom.map(d => (
                  <span key={d} className="text-[10px] font-mono bg-background/80 border border-border/70 rounded px-2 py-0.5">{d}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground mb-2">Human Escalation Trigger</p>
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50/80 border border-amber-200/60 dark:bg-amber-500/10 dark:border-amber-500/20">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">{agent.escalates}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MultiAgentTab() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold mb-1">ReliAgent — Multi-Agent Architecture</h2>
        <p className="text-sm text-muted-foreground">
          Three strategic agents, each owning a distinct <em>cognitive mission</em> across the product lifecycle — not tied to a single module, but drawing from every tool in ReliaSuite to accomplish their goal.
        </p>
      </div>

      <Card className="p-4 border-border/60 bg-secondary/30">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Design principle:</strong> Each agent represents a high-level engineering intent — Identify, Understand, Remove. An agent is not a wrapper around a single module; it is a persistent reasoning process that spans the entire DfR lifecycle and coordinates across FMEA, FRACAS, Life Data, ALT, RBD, and field data to fulfil its mission. The tools and modules are what the agents <em>use</em>, not what they <em>are</em>.
        </p>
      </Card>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Engineer Interface</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ArchBox
          icon={<Globe className="w-5 h-5 text-sky-500" />}
          title="Web Agent Panel (SaaS)"
          subtitle="Persistent AI chat sidebar embedded in the project workspace. Engineers interact in natural language directly inside ReliaSuite. No separate app required."
          pills={["React Chat UI", "Server-Sent Events", "Project-scoped context"]}
          color="border-sky-200 bg-sky-50/40 dark:border-sky-500/20 dark:bg-sky-500/5"
        />
        <ArchBox
          icon={<Network className="w-5 h-5 text-slate-500" />}
          title="OpenClaw Enterprise Bridge"
          subtitle="For enterprise customers: a ReliaSuite skill installed on their self-hosted OpenClaw instance. Brings full agent capability to Slack, Teams, and Discord."
          pills={["Slack", "Teams", "Discord", "Webhook API", "Self-hosted"]}
          color="border-slate-200 bg-slate-50/40 dark:border-slate-500/20 dark:bg-slate-500/5"
        />
      </div>

      <FlowArrow label="Natural language + project context" vertical />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Master Orchestrator</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <ArchBox
        icon={<Brain className="w-5 h-5 text-blue-500" />}
        title="ReliAgent Orchestrator (Live)"
        subtitle="Receives every engineer message and responds as a single Claude call with all specialist knowledge embedded in the system prompt — Discovery, Analysis, and Resolution expertise plus project-specific domain experts (e.g. Motor, Pump) extracted live from FMEA/FRACAS data. Response begins with an <agents> tag parsed into colored attribution badges. Conversations and messages persisted in PostgreSQL."
        pills={["Anthropic Claude", "Single-call orchestrator", "SSE streaming", "Project context injection", "Domain expert extraction", "PostgreSQL persistence"]}
        color="border-blue-200 bg-blue-50/40 dark:border-blue-500/20 dark:bg-blue-500/5"
      />

      <FlowArrow label="Activate mission agent" vertical />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Strategic Mission Agents</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-4">
        {MISSION_AGENTS.map(agent => (
          <MissionAgentCard key={agent.number} agent={agent} />
        ))}
      </div>

      <FlowArrow label="Coordinate across modules & compute" vertical />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">Capability Layer — What Agents Draw From</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {[
          { label: "Life Data Analysis", sub: "Weibull / Lognormal / Exp", color: "text-blue-600 dark:text-blue-400", bg: "border-blue-200 dark:border-blue-500/20" },
          { label: "FMEA", sub: "Failure mode worksheets, RPN", color: "text-amber-600 dark:text-amber-400", bg: "border-amber-200 dark:border-amber-500/20" },
          { label: "FRACAS", sub: "Field reports, corrective actions", color: "text-slate-600 dark:text-slate-400", bg: "border-slate-200 dark:border-slate-500/20" },
          { label: "RBD", sub: "System reliability, importance", color: "text-emerald-600 dark:text-emerald-400", bg: "border-emerald-200 dark:border-emerald-500/20" },
          { label: "ALT / HALT", sub: "Accelerated life testing", color: "text-sky-600 dark:text-sky-400", bg: "border-sky-200 dark:border-sky-500/20" },
          { label: "Reliability Demo", sub: "Binomial, SPRT, χ²", color: "text-blue-600 dark:text-blue-400", bg: "border-blue-200 dark:border-blue-500/20" },
          { label: "Reliability Growth", sub: "Crow-AMSAA, MTBF trend", color: "text-amber-600 dark:text-amber-400", bg: "border-amber-200 dark:border-amber-500/20" },
          { label: "Python Compute Engine", sub: "MLE, S-N, interference math", color: "text-muted-foreground", bg: "border-border" },
        ].map(({ label, sub, color, bg }) => (
          <div key={label} className={cn("rounded-lg border p-3 bg-card shadow-sm", bg)}>
            <p className={cn("text-xs font-semibold leading-snug", color)}>{label}</p>
            <p className="text-[10px] text-muted-foreground mt-1 font-mono leading-relaxed">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ArchBox
          icon={<Database className="w-5 h-5 text-emerald-500" />}
          title="PostgreSQL"
          subtitle="Project data, analysis results, agent memory checkpoints, and the immutable audit trail."
          pills={["Multi-tenant", "Drizzle ORM", "Audit log"]}
          color="border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5"
        />
        <ArchBox
          icon={<Cpu className="w-5 h-5 text-amber-500" />}
          title="Python Compute Engine"
          subtitle="All heavy reliability mathematics. Agents reason over the results; the engine does the calculation."
          pills={["Weibull MLE", "S-N curve", "Failure probability"]}
          color="border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5"
        />
        <ArchBox
          icon={<Users className="w-5 h-5 text-sky-500" />}
          title="Human-in-the-Loop Gates"
          subtitle="Interrupt nodes pause agent execution at defined checkpoints. No consequential action without explicit engineer approval."
          pills={["Two-key approval", "Draft-only outputs", "Reject & learn"]}
          color="border-sky-200 bg-sky-50/40 dark:border-sky-500/20 dark:bg-sky-500/5"
        />
      </div>

      <Card className="p-5 border-border/60">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <Bot className="w-4 h-4 text-muted-foreground" />
          End-to-End Example — Washing Machine Bearing Failure
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {[
            { text: "Field data: bearing failures spike at 3yr", gate: false },
            { text: "Discovery Agent flags: 'Occurrence pattern not in current FMEA'", gate: false },
            { text: "→ Human gate: engineer confirms anomaly is real", gate: true },
            { text: "Analysis Agent fits Weibull β=2.8 — clear wear-out", gate: false },
            { text: "ALT designed: 70°C grease degradation test", gate: false },
            { text: "→ Human gate: approve test plan", gate: true },
            { text: "Resolution Agent updates FMEA O-score: 4→7", gate: false },
            { text: "Corrective action: premium grease + redesigned seal", gate: false },
            { text: "Verification test passes — closure report generated", gate: false },
            { text: "Audit log entry: complete chain recorded", gate: false },
          ].map(({ text, gate }, i, arr) => (
            <span key={i} className="flex items-center gap-2">
              <span className={cn(
                "rounded px-2 py-1 border leading-snug",
                gate
                  ? "bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300"
                  : "bg-secondary border-border/60"
              )}>{text}</span>
              {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground/40 shrink-0" />}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

interface GuardrailSection {
  icon: React.ReactNode;
  color: string;
  title: string;
  description: string;
  items: { name: string; detail: string }[];
}

const GUARDRAIL_SECTIONS: GuardrailSection[] = [
  {
    icon: <Eye className="w-5 h-5 text-blue-500" />,
    color: "border-blue-200 bg-blue-50/40 dark:border-blue-500/20 dark:bg-blue-500/5",
    title: "Output Validation",
    description: "Every numerical output from an AI agent is independently verified before being shown to the engineer.",
    items: [
      { name: "Cross-calculation check", detail: "AI-generated Weibull parameters are re-fed into the Python compute engine and compared against independently computed values. Discrepancy > 1% triggers a warning." },
      { name: "Physics-of-failure sanity check", detail: "Activation energies, acceleration factors, and B-life values are bounded against known material limits. Values outside physics-plausible ranges are flagged with a ⚠ indicator." },
      { name: "Distribution plausibility", detail: "β < 0.5 triggers a 'infant mortality pattern — verify data quality' notice. β > 4.0 triggers a 'rapid wear-out — check usage assumptions' notice." },
      { name: "Structured output schema", detail: "All agent responses are parsed against a Zod schema before display. Malformed or incomplete responses are rejected and the agent is asked to retry." },
    ],
  },
  {
    icon: <Activity className="w-5 h-5 text-amber-500" />,
    color: "border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5",
    title: "Confidence & Uncertainty Quantification",
    description: "AI outputs are never presented as ground truth. Uncertainty is surfaced explicitly.",
    items: [
      { name: "Confidence banding on predictions", detail: "All reliability predictions include 90% confidence bounds calculated via chi-squared or bootstrap methods. Agents must report both the point estimate and the interval." },
      { name: "Data sufficiency warning", detail: "Weibull analysis with n < 6 failures triggers a 'limited sample — wide confidence bounds expected' notice. FMEA suggestions with no FRACAS history precedent are labeled 'low confidence'." },
      { name: "Model uncertainty disclosure", detail: "When the LLM is reasoning about a failure mode it has low precedent for, it discloses this: 'I have limited training data for this failure mechanism. Recommend consulting domain expert.'" },
      { name: "Competing model comparison", detail: "Distribution fitting always shows the top 3 candidate distributions with AIC/BIC scores, not just the 'winner'. Engineer chooses the final model." },
    ],
  },
  {
    icon: <Users className="w-5 h-5 text-emerald-500" />,
    color: "border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5",
    title: "Human-in-the-Loop Gates",
    description: "No AI output enters the official project record without explicit engineer sign-off.",
    items: [
      { name: "Two-key approval for critical decisions", detail: "Any AI suggestion that modifies FMEA S/O/D scores above 7, changes a B10 life estimate by > 20%, or closes a FRACAS corrective action requires approval from two named engineers." },
      { name: "Draft-only AI outputs", detail: "AI-generated FMEA rows, RCA summaries, and reliability reports are always created in 'draft' state. They appear with a blue AI-generated banner until an engineer explicitly approves them." },
      { name: "Escalation interrupt nodes", detail: "ReliAgent pauses at defined checkpoints (severity ≥ 8 failure modes, B10 life < 80% of target, corrective actions open > 30 days) and presents an explicit prompt before taking further action. The engineer must respond before the agent continues." },
      { name: "Reject and explain", detail: "Engineers can reject any AI suggestion. The rejection is logged with the engineer's reason. After 3 rejections of the same suggestion type, the agent adjusts its approach and notifies the engineer." },
    ],
  },
  {
    icon: <FileText className="w-5 h-5 text-sky-500" />,
    color: "border-sky-200 bg-sky-50/40 dark:border-sky-500/20 dark:bg-sky-500/5",
    title: "Reproducibility Ledger",
    description: "Every AI-assisted analysis must be reproducible and auditable for design review and regulatory submissions.",
    items: [
      { name: "Immutable audit trail", detail: "Every agent action is logged with: timestamp, agent ID, model version, input parameters, output, confidence score, and engineer approval status. Logs are append-only." },
      { name: "Model version pinning", detail: "The LLM model version used for each analysis is recorded. When the model is updated, prior analyses are not re-run — they remain linked to the version that produced them." },
      { name: "Input snapshot", detail: "The exact dataset and parameters used for each AI-assisted computation are stored in the audit log. An analysis can be reproduced exactly by replaying the stored inputs." },
      { name: "AI vs. Reality tracker", detail: "For each AI reliability prediction, the predicted failure rate is tracked against actual field failures. Prediction accuracy is reported monthly and used to calibrate future suggestions." },
    ],
  },
  {
    icon: <Lock className="w-5 h-5 text-amber-500" />,
    color: "border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5",
    title: "Data Privacy & Security",
    description: "Proprietary design data, supplier information, and field failure data never leave the organization's control boundary.",
    items: [
      { name: "No training data leakage", detail: "The AI integration uses Replit's managed proxy, which enforces that customer data is never used to train third-party models. API calls are stateless — no conversation history is retained by the LLM provider." },
      { name: "Tenant isolation", detail: "Each organization's data is isolated at the database level. The agent context window is scoped to the authenticated user's projects only — cross-tenant data access is architecturally impossible." },
      { name: "Enterprise self-hosted option", detail: "Organizations with strict data sovereignty requirements can deploy the OpenClaw enterprise bridge, keeping all data on their own infrastructure while still accessing ReliaSuite's analysis tools via API." },
      { name: "PII scrubbing before LLM calls", detail: "Engineer names, supplier names, and customer identifiers are replaced with anonymized tokens before being sent to the LLM. The token map is stored server-side and re-applied to responses." },
    ],
  },
  {
    icon: <Shield className="w-5 h-5 text-slate-500" />,
    color: "border-slate-200 bg-slate-50/40 dark:border-slate-500/20 dark:bg-slate-500/5",
    title: "AI Ethics & Governance",
    description: "ReliAgent is designed to augment engineering judgment, not replace it. These policies enforce that boundary.",
    items: [
      { name: "FMEA of the AI system", detail: "ReliAgent itself is subject to an FMEA. Failure modes include: hallucinated failure modes, underestimated severity, missed failure mechanisms, and incorrect escalation thresholds. Each has S/O/D scores and mitigations." },
      { name: "No autonomous regulatory submissions", detail: "AI agents are prohibited from generating or submitting any document that is part of a regulatory filing without explicit human authorship sign-off at the organization level." },
      { name: "Bias monitoring", detail: "AI suggestions are audited quarterly for systematic bias — e.g., consistently under-scoring occurrence for certain component categories. Bias findings trigger model recalibration and are disclosed in the audit log." },
      { name: "Ethical use policy acknowledgment", detail: "Engineers must acknowledge the AI Ethical Use Policy on first use and annually. The policy defines: permitted uses, prohibited automation, required human oversight steps, and escalation contacts." },
      { name: "AI literacy baseline", detail: "All ReliaSuite AI features include embedded micro-training: 'Why did the AI suggest this?' explanations, confidence indicator tooltips, and links to the relevant reliability standard. No black boxes." },
    ],
  },
];

function GuardrailSectionCard({ section }: { section: GuardrailSection }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={cn("rounded-xl border-2 overflow-hidden shadow-sm", section.color)}>
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-secondary/30 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3">
          {section.icon}
          <div>
            <p className="font-bold text-sm">{section.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{section.description}</p>
          </div>
        </div>
        <div className="shrink-0 ml-4">
          {open
            ? <ChevronDown className="w-4 h-4 text-muted-foreground" />
            : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>
      {open && (
        <div className="border-t border-border/60 divide-y divide-border/40">
          {section.items.map((item, i) => (
            <div key={i} className="px-5 py-4 hover:bg-secondary/20 transition-colors">
              <p className="text-sm font-semibold mb-1">{item.name}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GuardrailsTab() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold mb-1">AI Evaluation & Guardrails</h2>
        <p className="text-sm text-muted-foreground">
          ReliAgent is designed for safety-critical engineering decisions. These guardrails define how the system validates AI outputs, enforces human oversight, and maintains an auditable record for design review and regulatory submissions.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Guardrail Domains", value: "6", color: "text-foreground" },
          { label: "Validation Rules", value: "24", color: "text-blue-600 dark:text-blue-400" },
          { label: "Human Gates", value: "4", color: "text-amber-600 dark:text-amber-400" },
          { label: "Audit Points", value: "Every action", color: "text-emerald-600 dark:text-emerald-400" },
        ].map(({ label, value, color }) => (
          <Card key={label} className="p-4 shadow-sm">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className={cn("text-xl font-bold mt-1 font-mono", color)}>{value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5 border-amber-200 bg-amber-50/40 dark:border-amber-500/20 dark:bg-amber-500/5">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm mb-1">Core Principle: AI Augments, Never Replaces</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              In reliability engineering, a missed failure mode can result in product recalls, liability, or safety incidents. ReliAgent is explicitly designed as a <strong>decision-support system</strong>, not an autonomous decision-maker. Every consequential output is a suggestion that requires an engineer to evaluate, modify, and approve. The engineer's judgment is always the final authority.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {GUARDRAIL_SECTIONS.map(section => (
          <GuardrailSectionCard key={section.title} section={section} />
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── */
/* Prompts Tab                                                 */
/* ─────────────────────────────────────────────────────────── */

const KNOWLEDGE_WIKI_PIPELINE_DOC = `## Overview

Documents uploaded to ReliAgent (globally or per-project) are not passed to Claude as raw OCR text. Instead, they go through a **wiki compilation pipeline** (Karpathy-style) that uses claude-sonnet-4-6 to extract structured, dense wiki pages. These pages are then substituted into the agent's system prompt in place of raw text.

---

## Compilation Lifecycle

  Upload → extract text → INSERT knowledge_docs (compilationStatus:"pending")
       → runCompilation() fires (background, non-blocking)
         → UPDATE compilationStatus:"compiling"
         → Claude call: claude-sonnet-4-6 (max_tokens:4096)
         → parse JSON response → DELETE old pages → INSERT new pages
         → UPDATE compilationStatus:"compiled", wikiPageCount:N
              OR compilationStatus:"failed" (on Claude error / JSON parse error)

Manual recompile: POST /api/knowledge-docs/:id/compile  →  re-runs the same pipeline

Frontend polls every 3 seconds while any doc has compilationStatus:"pending" or "compiling", then re-fetches wiki pages once all are settled.

---

## Claude Compilation Prompt (verbatim)

SYSTEM:
You are an expert reliability engineering knowledge extraction agent. Your job is to read technical documents and extract structured, actionable knowledge into wiki pages optimized for reliability engineers and AI analysis agents.

Each wiki page should be dense with specific engineering data: MTBF values, failure rates, Weibull parameters (β, η), test results, design limits, material specs, corrective action records, standards citations.

Return ONLY a valid JSON object with this structure — no markdown wrapper, no explanation:
{
  "pages": [
    {
      "title": "Descriptive page title",
      "slug": "kebab-case-slug",
      "content": "## Section\\n\\nContent with specific numbers and data...",
      "tags": ["tag1", "tag2"]
    }
  ]
}

Valid tags (use only these): failure-rates, components, standards, test-data, requirements,
design-guidelines, fmea-data, mtbf-mttf, weibull-parameters, corrective-actions,
environmental-factors, materials, load-stress, qualification, maintenance

Guidelines:
- Create 3-8 focused pages per document (more for large technical specs)
- Each page covers exactly one topic
- Use markdown headers (##, ###) and tables where appropriate
- Always include specific numbers from the source
- Slugs must be globally unique and descriptive (include component name and topic)

USER:
Document title: [title]
Project context: [Project ID N | Global knowledge base]
Document content: [extracted text, truncated to 40,000 chars]

---

## What Gets Injected Into the System Prompt

When wiki pages exist for the project:

## Knowledge Base

The following knowledge has been compiled and structured from project documents. Use this
information to inform your analysis, answer questions, and provide precise, data-driven guidance.

### [Page Title]
*Tags: failure-rates, weibull-parameters*

[markdown content with specific reliability data]

---

### [Another Page Title]
*Tags: standards, design-guidelines*

[markdown content]

When a doc is still pending/compiling, its raw extracted text is appended as a fallback:

## Reference Documents
### [Doc Title]
[raw extracted text]

---

## Data Model

Table: knowledge_docs
  id                  serial PK
  title               text
  filename            text
  fileType            text (pdf | docx | txt)
  extractedText       text  (full raw OCR / extracted content)
  projectId           integer | null  (null = global, applies to all projects)
  isActive            boolean  (toggle to include/exclude without deleting)
  fileSizeBytes       integer
  compilationStatus   text  ("pending" | "compiling" | "compiled" | "failed")
  wikiPageCount       integer  (0 until compiled)
  createdAt           timestamp

Table: knowledge_wiki_pages
  id            serial PK
  projectId     integer | null  (mirrors source doc's projectId)
  sourceDocId   integer  (FK → knowledge_docs.id — cascade delete)
  slug          text  (kebab-case, descriptive, globally unique per project)
  title         text
  content       text  (markdown)
  tags          text[]  (from valid tag list above)
  createdAt     timestamp
  updatedAt     timestamp

---

## API Endpoints

GET    /api/knowledge-docs?projectId=N          List docs for project (no extractedText)
GET    /api/knowledge-docs?scope=global         List global docs only
POST   /api/knowledge-docs/upload               Multipart upload (triggers compilation)
POST   /api/knowledge-docs/:id/compile          Manually trigger / re-trigger compilation
PATCH  /api/knowledge-docs/:id                  Update title / isActive
DELETE /api/knowledge-docs/:id                  Delete doc + cascade delete its wiki pages

GET    /api/knowledge-wiki?projectId=N          List wiki pages (global + project)
DELETE /api/knowledge-wiki/by-doc/:docId        Delete all pages for one source doc

---

## Scope Rules

- Global docs (projectId=null): wiki pages appear in every project's agent context
- Project docs (projectId=N): wiki pages appear only in that project's conversations
- On each ReliAgent request: fetches wiki pages WHERE projectId IS NULL OR projectId = conv.projectId
- Both global and project wiki pages are merged into one ## Knowledge Base section in the system prompt

---

## UI Locations

Global docs:   Settings → AI Prompts → Agent Knowledge Base
Project docs:  Project Detail → Project Documents card
Wiki pages:    Settings → AI Prompts → Compiled Knowledge Wiki (global)
               Project Detail → Knowledge Wiki card (project-scoped)

Badge colours: pending=amber, compiling=blue+spinner, compiled=emerald+count, failed=red
Recompile button (wand icon): visible on pending or failed docs — triggers POST /compile`;


const SYSTEM_PROMPT_STATIC_HEADER = `You are **ReliAgent** — the primary AI reliability engineering orchestrator for ReliaSuite, a professional platform used by appliance and industrial product designers.

You are the single point of contact for the engineer. You synthesize expertise from three internal specialists and project-specific domain agents — the engineer never has to route themselves.

## Internal Specialists

### Discovery Specialist
Identifies failure modes. Scans FMEA coverage gaps (failure modes in FRACAS missing from FMEA), detects systemic failure patterns (3+ reports on same component), surfaces unmitigated high-severity risks (S≥8, no action), cross-references failure signatures against recall patterns.

### Analysis Specialist
Quantifies failure modes. Interprets Weibull parameters (β<1 infant mortality, β≈1 random, 1<β<3 early wear-out, β≥3 rapid wear-out), evaluates RBD system reliability and B10 life vs. targets, assesses ALT/HALT test adequacy, maintains model honesty by reporting confidence bounds.

### Resolution Specialist
Removes failure modes. Drafts corrective action plans (design-out > design guard > warning > process control > maintenance), plans verification tests (binomial, time-terminated χ², SPRT), tracks closure effectiveness, generates design-out reports tracing detection → root cause → action → verification → closure.`;

const SYSTEM_PROMPT_DOMAIN_TEMPLATE = `### Project-Specific Domain Experts
For this project, you have specialized sub-agent knowledge for these specific systems:
- **{SystemName} Expert**: Apply focused failure mode, root cause, and corrective action knowledge specific to {SystemName} components
  (one entry per unique system derived from FRACAS + FMEA — up to 12 systems)`;

const SYSTEM_PROMPT_PROTOCOL = `## Response Protocol

**Every response must start with this exact XML tag** listing which specialist(s) you are drawing from:
\`\`\`
<agents>discovery</agents>
<agents>analysis,domain:Motor</agents>
<agents>discovery,resolution,domain:Pump</agents>
\`\`\`

Available agent tokens: \`discovery\` | \`analysis\` | \`resolution\` | \`domain:{SystemName}\`

After the \`<agents>\` tag, respond as **one unified expert voice** — do NOT structure the response as "Discovery Agent says... Analysis Agent says...". Integrate all perspectives into a single coherent engineering answer.

## Engineering Standards

- **Always ground responses in the actual project data** below — cite specific FRACAS report numbers, FMEA entry components, Weibull β/η values, RPN scores by name
- Be direct and quantitative — no vague generalizations
- Use markdown: **bold** key terms, bullet lists, tables for data
- Escalation callouts to use when warranted:
  - ⚠ **FMEA COVERAGE GAP** — failure mode in FRACAS but not in FMEA
  - 🚨 **UNMITIGATED HIGH-SEVERITY RISK** — Severity ≥ 8 with no recommended action
  - ⚠ **SYSTEMIC FAILURE PATTERN** — 3+ FRACAS reports on same component
  - ⚠ **B10 LIFE MISS** — computed B10 < 80% of reliability target
  - 🚨 **CORRECTIVE ACTION INEFFECTIVE** — closed failure mode reappears in FRACAS
- End every response with a **specific next action** the engineer should take`;

const PROJECT_CONTEXT_SCHEMA = `## Project: {name}
- Description: {description}
- Status: {status}
- Created: {YYYY-MM-DD}

## FMEA Studies ({n} total)

### FMEA: {name} (System: {systemName}, Rev {revision})
- Total failure modes: {n}
- High RPN (>200): {n}
- Unmitigated high-severity (S≥8, no action): {n}

| Component | Failure Mode | Effect | S | O | D | RPN | Actions |
|---|---|---|---|---|---|---|---|
| ...top 15 rows by RPN... |

## FRACAS Reports ({n} total, {open} open, {critical} critical)

| # | Title | System | Failure Mode | Root Cause | Status | Severity |
|---|---|---|---|---|---|---|
| ...latest 30 reports... |

**Failures by system:** (top 5 by count)
**⚠ Systemic failure components (3+ reports):** (if any)

## Life Data Analyses ({n} total)

| Name | Distribution | Method | β (shape) | η (scale) | MTTF | R(90%) |
|---|---|---|---|---|---|---|
| ...all analyses... |

**Weibull shape interpretation:** (for each Weibull analysis)

## Reliability Block Diagrams ({n} total)
- {name}: System reliability = {pct}%, MTTF = {val} hrs`;

interface PromptBlock {
  id: string;
  label: string;
  type: "static" | "dynamic" | "schema";
  content: string;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded border border-border/40 hover:border-border/80"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function PromptSection({ id, label, type, content, defaultOpen = false }: PromptBlock & { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const typeColors: Record<string, string> = {
    static:  "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    dynamic: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    schema:  "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
  };
  const typeLabel: Record<string, string> = {
    static:  "static",
    dynamic: "dynamic · injected per request",
    schema:  "schema · injected per request",
  };
  return (
    <Card className="overflow-hidden">
      <button
        className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Code2 className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="font-mono text-sm font-semibold truncate">{label}</span>
          <Badge variant="outline" className={cn("text-[10px] font-mono shrink-0", typeColors[type])}>
            {typeLabel[type]}
          </Badge>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="border-t border-border/40">
          <div className="flex justify-end px-3 pt-2 pb-1">
            <CopyButton text={content} />
          </div>
          <pre className="px-4 pb-4 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words text-foreground/80 bg-muted/20 overflow-x-auto">
            {content}
          </pre>
        </div>
      )}
    </Card>
  );
}

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface AgentConfigRow {
  id: number;
  agentType: string;
  displayName: string;
  missionText: string;
  isActive: boolean;
  updatedAt: string;
}

interface MemStats {
  totalConversations: number;
  totalMessages: number;
  byProject: { projectId: number; conversations: number }[];
}

interface KnowledgeDocSummary {
  id: number;
  title: string;
  filename: string;
  fileType: string;
  projectId: number | null;
  isActive: boolean;
  fileSizeBytes: number;
  compilationStatus: string;
  wikiPageCount: number;
  createdAt: string;
}

interface WikiPage {
  id: number;
  projectId: number | null;
  sourceDocId: number;
  slug: string;
  title: string;
  content: string;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function PromptsTab() {
  const [configs, setConfigs] = useState<AgentConfigRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [loadingConfigs, setLoadingConfigs] = useState(true);
  const [resetting, setResetting] = useState(false);

  const [memStats, setMemStats] = useState<MemStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [globalDocs, setGlobalDocs] = useState<KnowledgeDocSummary[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const globalFileRef = useRef<HTMLInputElement>(null);

  const [globalWikiPages, setGlobalWikiPages] = useState<WikiPage[]>([]);
  const [expandedWiki, setExpandedWiki] = useState<number | null>(null);

  const fetchConfigs = useCallback(async () => {
    setLoadingConfigs(true);
    try {
      const res = await fetch(`${API_BASE}/agent-configs`);
      const data: AgentConfigRow[] = await res.json();
      setConfigs(data);
      const d: Record<string, string> = {};
      for (const c of data) d[c.agentType] = c.missionText;
      setDrafts(d);
    } finally {
      setLoadingConfigs(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await fetch(`${API_BASE}/anthropic/stats`);
      setMemStats(await res.json());
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchGlobalDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await fetch(`${API_BASE}/knowledge-docs?scope=global`);
      setGlobalDocs(await res.json());
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  const fetchGlobalWikiPages = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/knowledge-wiki`);
      if (res.ok) setGlobalWikiPages(await res.json());
    } catch { /* silent */ }
  }, []);

  const handleRecompileGlobalDoc = async (docId: number) => {
    setGlobalDocs(d => d.map(doc => doc.id === docId ? { ...doc, compilationStatus: "compiling" } : doc));
    await fetch(`${API_BASE}/knowledge-docs/${docId}/compile`, { method: "POST" });
  };

  // Poll while any global doc is compiling/pending
  useEffect(() => {
    const anyActive = globalDocs.some(d => d.compilationStatus === "compiling" || d.compilationStatus === "pending");
    if (!anyActive) return;
    const timer = setInterval(async () => {
      const res = await fetch(`${API_BASE}/knowledge-docs?scope=global`);
      if (!res.ok) return;
      const fresh: KnowledgeDocSummary[] = await res.json();
      setGlobalDocs(fresh);
      const stillActive = fresh.some(d => d.compilationStatus === "compiling" || d.compilationStatus === "pending");
      if (!stillActive) {
        clearInterval(timer);
        fetchGlobalWikiPages();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [globalDocs, fetchGlobalWikiPages]);

  const handleGlobalUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_BASE}/knowledge-docs/upload`, { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Upload failed");
      }
      await fetchGlobalDocs();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteGlobalDoc = async (id: number) => {
    await fetch(`${API_BASE}/knowledge-docs/${id}`, { method: "DELETE" });
    setGlobalDocs(d => d.filter(doc => doc.id !== id));
  };

  const handleToggleGlobalDoc = async (id: number, isActive: boolean) => {
    await fetch(`${API_BASE}/knowledge-docs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    setGlobalDocs(d => d.map(doc => doc.id === id ? { ...doc, isActive } : doc));
  };

  useEffect(() => {
    fetchConfigs();
    fetchStats();
    fetchGlobalDocs();
    fetchGlobalWikiPages();
  }, [fetchConfigs, fetchStats, fetchGlobalDocs, fetchGlobalWikiPages]);

  const handleSave = async (agentType: string) => {
    setSaving(s => ({ ...s, [agentType]: true }));
    try {
      const res = await fetch(`${API_BASE}/agent-configs/${agentType}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ missionText: drafts[agentType] }),
      });
      const updated: AgentConfigRow = await res.json();
      setConfigs(cs => cs.map(c => (c.agentType === agentType ? updated : c)));
      setSaved(s => ({ ...s, [agentType]: true }));
      setTimeout(() => setSaved(s => ({ ...s, [agentType]: false })), 2500);
    } finally {
      setSaving(s => ({ ...s, [agentType]: false }));
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch(`${API_BASE}/agent-configs/reset`, { method: "POST" });
      const data: AgentConfigRow[] = await res.json();
      setConfigs(data);
      const d: Record<string, string> = {};
      for (const c of data) d[c.agentType] = c.missionText;
      setDrafts(d);
    } finally {
      setResetting(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirmClear) { setConfirmClear(true); return; }
    setClearing(true);
    try {
      await fetch(`${API_BASE}/anthropic/conversations`, { method: "DELETE" });
      await fetchStats();
    } finally {
      setClearing(false);
      setConfirmClear(false);
    }
  };

  const specialistMeta: Record<string, { color: string; badge: string; icon: string }> = {
    discovery:  { color: "border-blue-200 dark:border-blue-800",   badge: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",  icon: "🔍" },
    analysis:   { color: "border-sky-200 dark:border-sky-800",     badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",      icon: "📊" },
    resolution: { color: "border-emerald-200 dark:border-emerald-800", badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: "✅" },
  };

  return (
    <div className="space-y-8">

      {/* ── Agent Skills ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <div>
            <h2 className="text-xl font-bold">Agent Skills</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Edit what each specialist knows. Changes apply immediately to all new ReliAgent conversations.
            </p>
          </div>
          <button
            onClick={handleReset}
            disabled={resetting}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border/50 hover:border-border px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-3 h-3", resetting && "animate-spin")} />
            Reset all to defaults
          </button>
        </div>

        {loadingConfigs ? (
          <div className="flex items-center gap-2 py-8 text-muted-foreground text-sm">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading agent configs…
          </div>
        ) : (
          <div className="space-y-3 mt-4">
            {configs.map(cfg => {
              const meta = specialistMeta[cfg.agentType] ?? specialistMeta.discovery;
              const isDirty = drafts[cfg.agentType] !== cfg.missionText;
              return (
                <Card key={cfg.agentType} className={cn("overflow-hidden border-2", meta.color)}>
                  <div className="px-4 pt-3 pb-2 flex items-center gap-3">
                    <span className="text-base">{meta.icon}</span>
                    <span className="font-semibold text-sm">{cfg.displayName}</span>
                    <Badge variant="outline" className={cn("text-[10px] font-mono", meta.badge)}>
                      {cfg.agentType}
                    </Badge>
                    {isDirty && (
                      <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-600 border-amber-500/20 ml-auto">
                        unsaved
                      </Badge>
                    )}
                    {!isDirty && cfg.updatedAt && (
                      <span className="text-[10px] text-muted-foreground font-mono ml-auto">
                        saved {new Date(cfg.updatedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="px-4 pb-3 space-y-2">
                    <textarea
                      className="w-full text-xs font-mono rounded-md border border-border/40 bg-muted/30 p-3 leading-relaxed resize-y min-h-[90px] focus:outline-none focus:ring-1 focus:ring-blue-500/40 text-foreground"
                      value={drafts[cfg.agentType] ?? ""}
                      onChange={e => setDrafts(d => ({ ...d, [cfg.agentType]: e.target.value }))}
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleSave(cfg.agentType)}
                        disabled={!isDirty || saving[cfg.agentType]}
                        className={cn(
                          "flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors font-medium",
                          isDirty && !saving[cfg.agentType]
                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                            : saved[cfg.agentType]
                              ? "bg-emerald-600/20 text-emerald-600 border border-emerald-500/30"
                              : "bg-muted text-muted-foreground cursor-not-allowed"
                        )}
                      >
                        {saving[cfg.agentType] ? (
                          <><RefreshCw className="w-3 h-3 animate-spin" /> Saving…</>
                        ) : saved[cfg.agentType] ? (
                          <><Check className="w-3 h-3" /> Saved</>
                        ) : (
                          "Save"
                        )}
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-border/40" />

      {/* ── Memory Management ── */}
      <div>
        <h2 className="text-xl font-bold mb-1">Memory Management</h2>
        <p className="text-sm text-muted-foreground mb-4">
          How ReliAgent remembers what was said — and what it does not carry between sessions.
        </p>

        {/* Memory model diagram */}
        <Card className="p-4 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Memory Model</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                label: "Conversation History",
                icon: "💬",
                color: "border-blue-200 dark:border-blue-800 bg-blue-500/5",
                badge: "persisted",
                badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                desc: "Every message in a conversation is stored in PostgreSQL and re-sent to Claude on each turn. Memory is scoped to one conversation.",
              },
              {
                label: "Project Context",
                icon: "📋",
                color: "border-amber-200 dark:border-amber-800 bg-amber-500/5",
                badge: "injected fresh",
                badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
                desc: "FMEA, FRACAS, Weibull, and RBD data is queried from the DB and injected into every request. Always reflects the latest project state.",
              },
              {
                label: "Cross-Conversation Memory",
                icon: "🚫",
                color: "border-slate-200 dark:border-slate-700 bg-slate-500/5",
                badge: "not implemented",
                badgeColor: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
                desc: "There is no memory between separate conversations. Each chat starts fresh — only the injected project data provides continuity.",
              },
            ].map(m => (
              <div key={m.label} className={cn("rounded-lg border-2 p-3 space-y-1.5", m.color)}>
                <div className="flex items-center gap-2">
                  <span className="text-base">{m.icon}</span>
                  <span className="text-xs font-semibold">{m.label}</span>
                </div>
                <Badge variant="outline" className={cn("text-[10px] font-mono", m.badgeColor)}>{m.badge}</Badge>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Stats */}
        <Card className="p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Conversation History Stats</p>
            <button onClick={fetchStats} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              <RefreshCw className={cn("w-3 h-3", loadingStats && "animate-spin")} /> Refresh
            </button>
          </div>
          {loadingStats ? (
            <div className="flex items-center gap-2 py-4 text-muted-foreground text-sm">
              <RefreshCw className="w-4 h-4 animate-spin" /> Loading…
            </div>
          ) : memStats ? (
            <div className="flex gap-6">
              <div>
                <p className="text-2xl font-bold tabular-nums">{memStats.totalConversations}</p>
                <p className="text-xs text-muted-foreground">total conversations</p>
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{memStats.totalMessages}</p>
                <p className="text-xs text-muted-foreground">total messages</p>
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {memStats.totalConversations > 0
                    ? Math.round(memStats.totalMessages / memStats.totalConversations)
                    : 0}
                </p>
                <p className="text-xs text-muted-foreground">avg messages / conversation</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No data</p>
          )}
        </Card>

        {/* Clear history */}
        <Card className="p-4 border-red-200 dark:border-red-900/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Clear Conversation History</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Permanently deletes all stored conversations and messages across all projects. This cannot be undone.
              </p>
            </div>
            <button
              onClick={handleClearHistory}
              disabled={clearing || memStats?.totalConversations === 0}
              className={cn(
                "shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors font-medium border",
                confirmClear
                  ? "bg-red-600 hover:bg-red-700 text-white border-transparent"
                  : "text-red-600 border-red-300 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/30",
                (clearing || memStats?.totalConversations === 0) && "opacity-50 cursor-not-allowed"
              )}
            >
              {clearing ? (
                <><RefreshCw className="w-3 h-3 animate-spin" /> Clearing…</>
              ) : confirmClear ? (
                "Confirm — delete all"
              ) : (
                "Clear all history"
              )}
            </button>
          </div>
          {confirmClear && !clearing && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-2 font-medium">
              Click "Confirm" again to permanently delete {memStats?.totalConversations ?? 0} conversations and {memStats?.totalMessages ?? 0} messages.
              <button onClick={() => setConfirmClear(false)} className="ml-2 underline text-muted-foreground">Cancel</button>
            </p>
          )}
        </Card>
      </div>

      <div className="border-t border-border/40" />

      {/* ── Agent Knowledge Base ── */}
      <div>
        <div className="flex items-start justify-between gap-4 mb-1">
          <div>
            <h2 className="text-xl font-bold">Agent Knowledge Base</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Documents uploaded here are injected into ReliAgent's context on every conversation, across all projects. Use this for standards (MIL-HDBK-217, IEC 60812), company design guidelines, or reference material that should always be available.
            </p>
          </div>
          <div className="shrink-0">
            <input
              ref={globalFileRef}
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={handleGlobalUpload}
            />
            <button
              onClick={() => globalFileRef.current?.click()}
              disabled={uploading}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                uploading
                  ? "opacity-50 cursor-not-allowed bg-muted border-border text-muted-foreground"
                  : "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
              )}
            >
              {uploading ? (
                <><RefreshCw className="w-3 h-3 animate-spin" /> Uploading…</>
              ) : (
                <><Upload className="w-3 h-3" /> Upload document</>
              )}
            </button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground font-mono mb-4">PDF · DOCX · TXT · max 25 MB</p>

        {uploadError && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="flex-1">{uploadError}</span>
            <button onClick={() => setUploadError(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        <Card className="divide-y divide-border/40">
          {loadingDocs ? (
            <div className="flex items-center gap-2 px-4 py-5 text-sm text-muted-foreground">
              <RefreshCw className="w-4 h-4 animate-spin" /> Loading documents…
            </div>
          ) : globalDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
              <FileText className="w-8 h-8 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No global knowledge documents yet.</p>
              <p className="text-xs text-muted-foreground/60">Upload a PDF or DOCX to give all agents shared reference material.</p>
            </div>
          ) : (
            globalDocs.map(doc => (
              <div key={doc.id} className="flex items-center gap-3 px-4 py-3">
                <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-muted-foreground font-mono">
                      {doc.filename} · {formatBytes(doc.fileSizeBytes)} · {doc.fileType.toUpperCase()}
                    </p>
                    {doc.compilationStatus === "pending" && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">pending</span>
                    )}
                    {doc.compilationStatus === "compiling" && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" />compiling
                      </span>
                    )}
                    {doc.compilationStatus === "compiled" && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-2.5 h-2.5" />{doc.wikiPageCount} pages
                      </span>
                    )}
                    {doc.compilationStatus === "failed" && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">failed</span>
                    )}
                  </div>
                </div>
                {(doc.compilationStatus === "failed" || doc.compilationStatus === "pending") && (
                  <button
                    onClick={() => handleRecompileGlobalDoc(doc.id)}
                    title="Recompile to wiki"
                    className="text-muted-foreground hover:text-blue-500 transition-colors"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleToggleGlobalDoc(doc.id, !doc.isActive)}
                  title={doc.isActive ? "Disable (exclude from prompts)" : "Enable (include in prompts)"}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {doc.isActive
                    ? <ToggleRight className="w-5 h-5 text-blue-500" />
                    : <ToggleLeft className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => handleDeleteGlobalDoc(doc.id)}
                  className="text-muted-foreground hover:text-red-500 transition-colors"
                  title="Delete document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </Card>

        {globalDocs.length > 0 && (
          <p className="text-xs text-muted-foreground mt-2 font-mono">
            {globalDocs.filter(d => d.isActive).length} of {globalDocs.length} active — toggle to include/exclude from prompts without deleting
          </p>
        )}

        {/* ── Global Wiki Pages ── */}
        {globalWikiPages.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              <p className="text-sm font-semibold">Compiled Knowledge Wiki</p>
              <span className="text-[11px] font-mono text-muted-foreground">{globalWikiPages.length} pages</span>
            </div>
            <Card className="divide-y divide-border/40">
              {globalWikiPages.map(page => (
                <div key={page.id} className="px-4 py-2.5">
                  <button
                    className="w-full flex items-center gap-2 text-left group"
                    onClick={() => setExpandedWiki(expandedWiki === page.id ? null : page.id)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium group-hover:text-primary transition-colors">{page.title}</p>
                      {page.tags && page.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {page.tags.map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    {expandedWiki === page.id
                      ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                  </button>
                  {expandedWiki === page.id && (
                    <pre className="mt-2 text-[11px] text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed max-h-60 overflow-y-auto bg-secondary/20 rounded-lg p-3 border border-border/40">
                      {page.content}
                    </pre>
                  )}
                </div>
              ))}
            </Card>
          </div>
        )}
      </div>

      <div className="border-t border-border/40" />

      {/* ── Prompt Reference (existing read-only sections) ── */}
      <div>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold">Prompt Reference</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Every prompt sent to Claude on each ReliAgent request — verbatim. Dynamic sections are assembled server-side per conversation turn.
            </p>
          </div>
          <div className="flex flex-col gap-1 text-right shrink-0">
            <div className="flex items-center gap-2 justify-end">
              <Bot className="w-4 h-4 text-blue-500" />
              <span className="font-mono text-sm text-blue-600 dark:text-blue-400">claude-sonnet-4-6</span>
            </div>
            <span className="text-xs text-muted-foreground font-mono">pattern: orchestrator</span>
          </div>
        </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-xs mb-6">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400 font-mono">
          <div className="w-2 h-2 rounded-full bg-blue-500" />
          static — same for every request
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400 font-mono">
          <div className="w-2 h-2 rounded-full bg-amber-500" />
          dynamic · injected — built from project data at request time
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-slate-500/10 border-slate-500/20 text-slate-600 dark:text-slate-400 font-mono">
          <div className="w-2 h-2 rounded-full bg-slate-400" />
          schema — template showing injected data structure
        </div>
      </div>

      {/* Section 1 — System Prompt Assembly */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">1 · System Prompt (assembled in order)</h3>
        <div className="space-y-2">
          <PromptSection
            id="header"
            label="ReliAgent Identity + Specialist Definitions"
            type="static"
            defaultOpen={true}
            content={SYSTEM_PROMPT_STATIC_HEADER}
          />
          <PromptSection
            id="domain"
            label="Domain Expert Section  ↳  {{domain_expert_section}}"
            type="dynamic"
            defaultOpen={false}
            content={`Source: getProjectSystems(projectId)\n  → queries FRACAS reports (fracas_reports.system column)\n  → queries FMEA failure modes (fmea_failure_modes.component column)\n  → deduplicates, trims, filters empty / length > 40, caps at 12 systems\n  → if 0 systems found: this section is omitted entirely\n\nInjected template (one line per system):\n\n${SYSTEM_PROMPT_DOMAIN_TEMPLATE}`}
          />
          <PromptSection
            id="protocol"
            label="Response Protocol + Engineering Standards"
            type="static"
            defaultOpen={false}
            content={SYSTEM_PROMPT_PROTOCOL}
          />
          <PromptSection
            id="context"
            label="Project Data Block  ↳  {{project_context}}"
            type="dynamic"
            defaultOpen={false}
            content={`Source: buildProjectContext(projectId)\n  → pulled fresh from PostgreSQL on every request\n  → injected verbatim after the heading "## Current Project Data"\n\nSee Section 2 below for the full schema of what is injected.`}
          />
        </div>
      </div>

      {/* Section 2 — Project Context Schema */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">2 · Project Context Injection Schema</h3>
        <div className="space-y-2">
          <PromptSection
            id="context-schema"
            label="buildProjectContext() — full output schema"
            type="schema"
            defaultOpen={true}
            content={PROJECT_CONTEXT_SCHEMA}
          />
          <Card className="p-4">
            <p className="text-xs font-mono text-muted-foreground mb-3 font-semibold uppercase tracking-widest">Data sources & limits</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { table: "projects", columns: "name, description, status, created_at", limit: "1 row (current project)" },
                { table: "fmea_studies + fmea_failure_modes", columns: "component, failure_mode, failure_effect, severity, occurrence, detection, rpn, recommended_actions", limit: "All studies; top 15 failure modes by RPN per study" },
                { table: "fracas_reports", columns: "report_number, title, system, component, failure_mode, root_cause, status, severity", limit: "Latest 30 reports (ORDER BY created_at DESC)" },
                { table: "life_data_analyses", columns: "name, distribution_type, estimation_method, beta, eta, mttf, reliability_90", limit: "All analyses for project" },
                { table: "rbd_diagrams", columns: "name, system_reliability, system_mttf", limit: "All RBDs for project" },
              ].map(row => (
                <div key={row.table} className="rounded-md border border-border/40 bg-muted/20 p-3 space-y-1">
                  <p className="font-mono text-xs font-semibold text-foreground">{row.table}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{row.columns}</p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-mono">{row.limit}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Section 3 — Agent Token Protocol */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">3 · Agent Token Protocol</h3>
        <Card className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            Every Claude response must begin with <code className="font-mono bg-muted px-1 rounded text-xs">&lt;agents&gt;…&lt;/agents&gt;</code>.
            The frontend strips this tag, parses the comma-separated tokens, and renders them as badge pills in the chat header.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { token: "discovery",      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",    desc: "Scanning for coverage gaps, patterns, unmitigated risks" },
              { token: "analysis",       color: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",        desc: "Weibull, RBD, ALT/HALT quantification" },
              { token: "resolution",     color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", desc: "Corrective action planning, verification, closure" },
              { token: "domain:{System}",color: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20", desc: "Project-specific system expert (e.g. domain:Motor)" },
            ].map(t => (
              <div key={t.token} className="flex items-start gap-3 rounded-md border border-border/40 bg-muted/20 p-3">
                <Badge variant="outline" className={cn("font-mono text-[11px] shrink-0 mt-0.5", t.color)}>{t.token}</Badge>
                <p className="text-xs text-muted-foreground leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-mono font-semibold mb-2">Example response openings:</p>
            <pre className="text-xs font-mono bg-muted/30 rounded p-3 leading-relaxed text-foreground/80">{`<agents>discovery</agents>\n<agents>analysis,domain:Motor</agents>\n<agents>discovery,resolution,domain:Pump</agents>`}</pre>
          </div>
        </Card>
      </div>

      {/* Section 4 — Escalation Callouts */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">4 · Escalation Callout Symbols</h3>
        <Card className="divide-y divide-border/40">
          {[
            { symbol: "⚠", token: "FMEA COVERAGE GAP",            trigger: "Failure mode appears in FRACAS but has no matching entry in FMEA", severity: "warning" },
            { symbol: "🚨", token: "UNMITIGATED HIGH-SEVERITY RISK", trigger: "FMEA entry with Severity ≥ 8 and no recommended actions recorded",  severity: "critical" },
            { symbol: "⚠", token: "SYSTEMIC FAILURE PATTERN",       trigger: "3 or more FRACAS reports on the same component",                     severity: "warning" },
            { symbol: "⚠", token: "B10 LIFE MISS",                  trigger: "Computed B10 life is less than 80% of the stated reliability target", severity: "warning" },
            { symbol: "🚨", token: "CORRECTIVE ACTION INEFFECTIVE",  trigger: "A previously closed failure mode reappears in new FRACAS reports",   severity: "critical" },
          ].map(e => (
            <div key={e.token} className="flex items-start gap-3 px-4 py-3">
              <span className="text-base shrink-0 mt-0.5">{e.symbol}</span>
              <div className="min-w-0">
                <p className={cn("font-mono text-xs font-semibold", e.severity === "critical" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400")}>
                  {e.token}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{e.trigger}</p>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Section 5 — SSE Streaming Protocol */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">5 · SSE Streaming Event Types</h3>
        <Card className="divide-y divide-border/40">
          {[
            { event: "status",       payload: '{ type: "status", text: "..." }',          desc: "Shown in the typing indicator above the response stream" },
            { event: "content",      payload: '{ type: "content", text: "..." }',          desc: "Streamed text chunk — appended to the message in real time" },
            { event: "title_update", payload: '{ type: "title_update", title: "..." }',    desc: "Auto-generated conversation title after the first response" },
            { event: "done",         payload: '{ type: "done" }',                          desc: "Stream complete — re-enables send button, persists message to DB" },
            { event: "error",        payload: '{ type: "error", message: "..." }',         desc: "Claude API or server error — displayed inline in red" },
          ].map(e => (
            <div key={e.event} className="flex items-start gap-3 px-4 py-3">
              <Badge variant="outline" className="font-mono text-[11px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 shrink-0 mt-0.5">{e.event}</Badge>
              <div className="min-w-0">
                <code className="font-mono text-[11px] text-foreground/70">{e.payload}</code>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{e.desc}</p>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Section 7 — RBD Math Pipeline */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">7 · RBD Math Pipeline</h3>
        <div className="space-y-2">
          <PromptSection
            id="rbd-math-pipeline"
            label="Reliability Block Diagram — math foundations & solver pipeline"
            type="static"
            defaultOpen={false}
            content={`# RBD Math Pipeline (per Relyence 2026 foundations)

## Two solver paths

ReliaSuite RBD has two complementary engines:

1. **Analytical Compute** (TS, instant)
   - Series:    Rs(t) = ∏ Ri(t)
   - Parallel:  Rp(t) = 1 - ∏ (1 - Ri(t))
   - k-out-of-n: Rk/n = Σ_{i=k..n} C(n,i) · R^i · (1-R)^(n-i)
   - Block R(t): exponential R = exp(-t/MTTF), Weibull R = exp(-(t/η)^β)
   - System MTTF: trapezoidal integration of Rs(t) over [0, 10·max_block_MTTF]
   - Best for: non-repairable systems, quick design exploration.

2. **Monte Carlo** (Python, ~5k iterations)
   - Inverse-transform sampling: TTF = -MTTF·ln(U) (exp), η·(-ln U)^(1/β) (Weibull)
   - Repairable blocks: alternating TTF/TTR cycles (TTR ~ exp(MTTR))
   - Standby: cold (no failure during standby), hot (active rate), warm (custom rate)
   - Path-set DFS finds all minimal source→sink paths; system up at t iff any path is fully up
   - Estimators per time point:
     · Reliability: P[T_first_failure > t]  → R(t) = (#never_failed_by_t)/N
     · Availability: time-fraction up across all runs
     · Hazard: h(t) = w(t) / A(t), w(t) from binned failures
   - **Confidence Bounds (Clopper-Pearson)**: exact binomial via Beta quantiles
     · Lower = Beta⁻¹(α/2; k, n-k+1)
     · Upper = Beta⁻¹(1-α/2; k+1, n-k)
   - Steady-state metrics:
     · A∞ = mean(A(t)) over the last 25% of horizon
     · MTBF = total_uptime / num_failures (system-level)
     · MTTR = total_downtime / num_failures

## When to use which

| Scenario                          | Use Compute | Use Monte Carlo |
|-----------------------------------|-------------|-----------------|
| Non-repairable, exponential       | ✓           | optional (CB)   |
| Non-repairable, Weibull           | ✓           | optional (CB)   |
| Repairable (any MTTR set)         | ✗           | ✓ required      |
| Standby redundancy (cold/warm)    | approx      | ✓ exact         |
| Need confidence bounds            | ✗           | ✓               |
| A∞, MTBF, MTTR system-level       | ✗           | ✓               |

## Block configuration UI

Each component block exposes:
- **Failure Model**: distribution (exp/Weibull), MTTF, β, η
- **Repair Model**: MTTR (blank = non-repairable)
- **Redundancy**: none / k-out-of-n / standby (k,n + standby type)

## API endpoints

- POST /api/rbd/:id/compute        → analytical (instant)
- POST /api/rbd/:id/monte-carlo    → proxies to py-engine, ~3-10s for 5000 runs
  - body: { numIterations, confidenceLevel, numTimePoints }

## References

- Relyence (2026): "Mathematical Foundations for Reliability Block Diagrams" — uploaded to global knowledge base.
- MIL-HDBK-217F (parts count); IEC 61078 (RBD method).
`}
          />
        </div>
      </div>

      {/* Section 6 — Knowledge Wiki Pipeline */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-3">6 · Knowledge Wiki Pipeline</h3>
        <div className="space-y-2">
          <PromptSection
            id="wiki-pipeline"
            label="Knowledge Wiki — full pipeline documentation"
            type="dynamic"
            defaultOpen={true}
            content={KNOWLEDGE_WIKI_PIPELINE_DOC}
          />
          <Card className="p-4">
            <p className="text-xs font-mono text-muted-foreground mb-3 font-semibold uppercase tracking-widest">Compilation data sources & tables</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { table: "knowledge_docs", columns: "id, title, extractedText, projectId, compilationStatus, wikiPageCount", limit: "All active docs (compilationStatus = pending|compiling|compiled|failed)" },
                { table: "knowledge_wiki_pages", columns: "id, projectId, sourceDocId, slug, title, content (md), tags[]", limit: "WHERE projectId IS NULL OR projectId = conv.projectId" },
              ].map(row => (
                <div key={row.table} className="rounded-md border border-border/40 bg-muted/20 p-3 space-y-1">
                  <p className="font-mono text-xs font-semibold text-foreground">{row.table}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{row.columns}</p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-mono">{row.limit}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
}

export default function Settings() {
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm">App preferences, architecture, and AI governance</p>
        </div>

        <Tabs defaultValue="app">
          <TabsList className="mb-6 flex flex-wrap gap-1 h-auto">
            <TabsTrigger value="app">App Settings</TabsTrigger>
            <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
            <TabsTrigger value="architecture">Architecture</TabsTrigger>
            <TabsTrigger value="multiagent">Multi-Agent</TabsTrigger>
            <TabsTrigger value="prompts">AI Prompts</TabsTrigger>
            <TabsTrigger value="guardrails">AI Guardrails</TabsTrigger>
          </TabsList>
          <TabsContent value="app">
            <AppSettingsTab />
          </TabsContent>
          <TabsContent value="roadmap">
            <RoadmapTab />
          </TabsContent>
          <TabsContent value="architecture">
            <ArchitectureTab />
          </TabsContent>
          <TabsContent value="multiagent">
            <MultiAgentTab />
          </TabsContent>
          <TabsContent value="prompts">
            <PromptsTab />
          </TabsContent>
          <TabsContent value="guardrails">
            <GuardrailsTab />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
