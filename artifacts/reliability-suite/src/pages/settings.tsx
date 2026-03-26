import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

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
    name: "AI Failure Mode Suggestions",
    phase: 2,
    requirements: [
      { title: "LLM-powered FMEA pre-fill", description: "Suggest failure modes based on component type and system description", status: "planned" },
      { title: "Historical pattern matching", description: "Surface similar failures from existing FRACAS history", status: "planned" },
    ],
  },
  {
    name: "Auto Distribution Selection",
    phase: 2,
    requirements: [
      { title: "AI best-fit recommendation", description: "Automatically recommend the best distribution based on uploaded data", status: "planned" },
      { title: "Goodness-of-fit scoring", description: "Rank distributions by AIC / BIC and present with confidence indicators", status: "planned" },
    ],
  },
  {
    name: "Natural Language Query",
    phase: 2,
    requirements: [
      { title: "Plain-English reliability queries", description: "Ask questions about life data, FMEA, and FRACAS in natural language", status: "planned" },
      { title: "Query-to-chart conversion", description: "Auto-generate charts and tables from NL prompts", status: "planned" },
    ],
  },
  {
    name: "Root Cause Analysis AI",
    phase: 2,
    requirements: [
      { title: "Automated RCA from FRACAS patterns", description: "Identify recurring root causes across failure reports", status: "planned" },
      { title: "RCA report generation", description: "Draft corrective action reports with AI-written summaries", status: "planned" },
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
    name: "Reliability Copilot",
    phase: 2,
    requirements: [
      { title: "In-app AI assistant", description: "Chat-based guidance for any module in the application", status: "planned" },
      { title: "Contextual help & interpretation", description: "Explain results, suggest next steps, and answer domain questions", status: "planned" },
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
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
  },
  "in-progress": {
    label: "In Progress",
    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    icon: <Clock className="w-4 h-4 text-cyan-400 shrink-0" />,
  },
  planned: {
    label: "Planned",
    color: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    icon: <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />,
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
      isPhase2 ? "border-violet-500/20 bg-violet-500/5" : "border-border/50 bg-card"
    )}>
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-secondary/30 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3 min-w-0">
          {isPhase2
            ? <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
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
            <Badge className="text-xs border border-violet-500/30 bg-violet-500/10 text-violet-300">Phase 2</Badge>
          )}
          {open
            ? <ChevronDown className="w-4 h-4 text-muted-foreground" />
            : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-border/40 divide-y divide-border/30">
          {mod.requirements.map((req, i) => {
            const cfg = STATUS_CONFIG[req.status];
            return (
              <div key={i} className="flex items-start gap-3 px-5 py-3 hover:bg-secondary/20 transition-colors">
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

export default function Settings() {
  const phase1 = MODULES.filter(m => m.phase === 1);
  const phase2 = MODULES.filter(m => m.phase === 2);

  const totalDone = MODULES.flatMap(m => m.requirements).filter(r => r.status === "done").length;
  const totalReqs = MODULES.flatMap(m => m.requirements).length;
  const phase1Done = phase1.flatMap(m => m.requirements).filter(r => r.status === "done").length;
  const phase1Total = phase1.flatMap(m => m.requirements).length;
  const phase2Total = phase2.flatMap(m => m.requirements).length;

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Roadmap</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm">Requirements tracker — Phase 1 delivered · Phase 2 planned</p>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Total Requirements</p>
            <p className="text-3xl font-bold mt-1 font-mono">{totalReqs}</p>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-sm">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Phase 1 Delivered</p>
            <p className="text-3xl font-bold mt-1 font-mono text-emerald-400">{phase1Done}</p>
            <div className="w-full h-1 rounded-full bg-secondary mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((phase1Done / phase1Total) * 100)}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 shadow-sm">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Phase 2 Planned</p>
            <p className="text-3xl font-bold mt-1 font-mono text-violet-400">{phase2Total}</p>
          </div>
          <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Overall Progress</p>
            <p className="text-3xl font-bold mt-1 font-mono">{Math.round((totalDone / totalReqs) * 100)}%</p>
            <div className="w-full h-1 rounded-full bg-secondary mt-2 overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((totalDone / totalReqs) * 100)}%` }} />
            </div>
          </div>
        </div>

        {/* Phase 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-emerald-500/20" />
            <span className="text-xs font-mono font-semibold text-emerald-400 uppercase tracking-widest">Phase 1 — Core Modules</span>
            <div className="h-px flex-1 bg-emerald-500/20" />
          </div>
          <div className="space-y-3">
            {phase1.map(mod => <ModuleCard key={mod.name} mod={mod} />)}
          </div>
        </div>

        {/* Phase 2 */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-violet-500/20" />
            <span className="text-xs font-mono font-semibold text-violet-400 uppercase tracking-widest">Phase 2 — AI Agentic Features</span>
            <div className="h-px flex-1 bg-violet-500/20" />
          </div>
          <div className="space-y-3">
            {phase2.map(mod => <ModuleCard key={mod.name} mod={mod} />)}
          </div>
        </div>
      </div>
    </Layout>
  );
}
