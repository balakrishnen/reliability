import { Link } from "wouter";
import { ShieldAlert, GitFork, Sigma, TrendingDown, ArrowRight, Lightbulb, Search, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    num: "1",
    label: "Identify Failure Modes",
    color: "border-blue-300/60 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800/50",
    labelColor: "text-blue-700 dark:text-blue-300",
    numBg: "bg-blue-600 text-white",
    icon: Search,
    desc: "Discover failure modes early — in design, not in the customer's home.",
    tools: [
      { label: "FMEA", href: "/fmea", icon: ShieldAlert },
      { label: "Fault Tree Analysis", href: "/fta", icon: GitFork },
    ],
  },
  {
    num: "2",
    label: "Understand Failure Modes",
    color: "border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50",
    labelColor: "text-amber-700 dark:text-amber-300",
    numBg: "bg-amber-500 text-white",
    icon: Lightbulb,
    desc: "Physics of failure, root cause analysis, and stress/strength dynamics.",
    tools: [
      { label: "Stress-Strength", href: "/stress-strength", icon: Sigma },
      { label: "S-N Curve", href: "/sn-analysis", icon: TrendingDown },
    ],
  },
  {
    num: "3",
    label: "Remove Failure Modes",
    color: "border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800/50",
    labelColor: "text-emerald-700 dark:text-emerald-300",
    numBg: "bg-emerald-600 text-white",
    icon: Wrench,
    desc: "Material selection, design guidelines, and engineering corrective actions.",
    tools: [],
    note: "Corrective actions tracked in FRACAS (Field & Deployment phase)",
  },
];

interface Props {
  activeHref?: string;
}

export function DfrDdBanner({ activeHref }: Props) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">DfR · Phase 2</p>
          <h3 className="text-sm font-bold text-foreground">Design Development Workflow</h3>
        </div>
        <p className="text-[11px] text-muted-foreground max-w-xs text-right hidden md:block leading-snug">
          Most cost-effective to remove failure modes here — not in V&amp;V or production.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {STEPS.map((step, i) => {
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
              {i < STEPS.length - 1 && (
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
