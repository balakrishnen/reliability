import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Activity, AlertCircle, FolderKanban, ShieldAlert,
  LineChart, GitMerge, Award, BarChart3, FlaskConical, Layers,
  ArrowRight, AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

const BOK_SECTIONS = [
  {
    part: "§I",
    title: "Reliability Fundamentals",
    color: "border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20",
    labelColor: "text-amber-700 dark:text-amber-400",
    icon: Award,
    tools: [],
    gaps: ["Leadership & ethics", "CAPA / RCA", "Cost of poor reliability"],
  },
  {
    part: "§II",
    title: "Risk Management",
    color: "border-orange-400/40 bg-orange-50/50 dark:bg-orange-950/20",
    labelColor: "text-orange-700 dark:text-orange-400",
    icon: ShieldAlert,
    tools: [
      { label: "FMEA", href: "/fmea", desc: "II.B.2 — Failure Modes & Effects Analysis" },
      { label: "Fault Tree Analysis", href: "/fta", desc: "II.B.1 — Top-down deductive failure analysis" },
      { label: "Risk Matrix", href: "/risk-matrix", desc: "II.B — Severity × Likelihood risk assessment" },
    ],
    gaps: ["Hazard analysis (HAZOP)"],
  },
  {
    part: "§III",
    title: "Probability & Statistics",
    color: "border-rose-400/40 bg-rose-50/50 dark:bg-rose-950/20",
    labelColor: "text-rose-700 dark:text-rose-400",
    icon: BarChart3,
    tools: [
      { label: "Life Data Analysis", href: "/life-data", desc: "III.A.3 — Probability distributions & Weibull" },
      { label: "FRACAS", href: "/fracas", desc: "III.B.6 — Failure reporting & corrective action" },
    ],
    gaps: ["SPC / process capability"],
  },
  {
    part: "§IV",
    title: "Testing & Modeling",
    color: "border-cyan-400/40 bg-cyan-50/50 dark:bg-cyan-950/20",
    labelColor: "text-cyan-700 dark:text-cyan-400",
    icon: FlaskConical,
    tools: [
      { label: "RBD", href: "/rbd", desc: "IV.C.1 — Reliability block diagrams & models" },
      { label: "S-N Curve Analysis", href: "/sn-analysis", desc: "IV.C.2/3 — Fatigue & physics-of-failure models" },
      { label: "ALT — Arrhenius", href: "/alt", desc: "IV.B — Accelerated Life Testing model" },
    ],
    gaps: ["Qualification testing planning"],
  },
  {
    part: "§V",
    title: "Life-Cycle Reliability",
    color: "border-teal-400/40 bg-teal-50/50 dark:bg-teal-950/20",
    labelColor: "text-teal-700 dark:text-teal-400",
    icon: Layers,
    tools: [
      { label: "Stress-Strength", href: "/stress-strength", desc: "V.A — Statistical interference analysis" },
      { label: "Maintainability", href: "/maintainability", desc: "V.C — MTBF · MTTR · Availability" },
    ],
    gaps: ["Design of Experiments (DOE)", "DfR programme planning"],
  },
];

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();
  const [, navigate] = useLocation();

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Reliability Dashboard</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm">System Overview & Key Metrics</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="h-32 bg-secondary/20 animate-pulse border-border/50" />
            ))}
          </div>
        ) : isError || !summary ? (
          <div className="p-6 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 font-mono text-sm">
            Failed to load dashboard metrics. Check API connection.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard
                title="Active Projects"
                value={summary.activeProjects.toString()}
                subtitle={`Out of ${summary.totalProjects} total`}
                icon={FolderKanban}
                color="text-blue-400"
                bg="bg-blue-400/10"
              />
              <MetricCard
                title="Open FRACAS"
                value={summary.openFracasReports.toString()}
                subtitle={`${summary.criticalFracasReports} critical issues`}
                icon={Activity}
                color={summary.openFracasReports > 0 ? "text-orange-400" : "text-emerald-400"}
                bg={summary.openFracasReports > 0 ? "bg-orange-400/10" : "bg-emerald-400/10"}
              />
              <MetricCard
                title="High RPN Modes"
                value={summary.highRpnFailureModes.toString()}
                subtitle="Across all FMEA studies"
                icon={ShieldAlert}
                color={summary.highRpnFailureModes > 0 ? "text-red-400" : "text-emerald-400"}
                bg={summary.highRpnFailureModes > 0 ? "bg-red-400/10" : "bg-emerald-400/10"}
              />
              <MetricCard
                title="Total Analyses"
                value={(summary.totalAnalyses + summary.totalRbdDiagrams).toString()}
                subtitle="Life Data & RBDs"
                icon={AlertCircle}
                color="text-blue-500"
                bg="bg-blue-500/10 border-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="p-6 border-border/50 shadow-lg shadow-black/20">
                <h3 className="text-lg font-semibold mb-6">Recent Activity</h3>
                <div className="space-y-6">
                  {summary.recentActivity?.length > 0 ? summary.recentActivity.map((activity: any, i: number) => (
                    <div key={i} className="flex gap-4 items-start relative before:absolute before:left-[11px] before:top-8 before:bottom-[-24px] before:w-[2px] before:bg-border/50 last:before:hidden">
                      <div className="w-6 h-6 rounded-full bg-secondary border-2 border-card z-10 flex items-center justify-center" />
                      <div className="flex-1 pb-2">
                        <p className="text-sm">
                          <span className="font-semibold text-foreground capitalize">{activity.action}</span>{' '}
                          <span className="text-muted-foreground uppercase text-xs tracking-wider font-mono px-1.5 py-0.5 rounded bg-secondary/50 mx-1">{activity.type.replace('_', ' ')}</span>{' '}
                          <span className="text-foreground">{activity.name}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">
                          {format(new Date(activity.timestamp), "MMM d, yyyy HH:mm")}
                        </p>
                      </div>
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground font-mono">No recent activity.</p>
                  )}
                </div>
              </Card>

              <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border/30 h-full min-h-[300px] flex items-center justify-center bg-secondary/20">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent mix-blend-overlay" />
                <div className="text-center z-10 p-8">
                  <Activity className="w-12 h-12 text-primary/40 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-foreground">System Health Normal</h3>
                  <p className="text-muted-foreground mt-2 max-w-sm text-sm font-mono">
                    All reliability modules are operating nominally. Begin a new analysis to populate advanced metrics.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold">Tools by ASQ CRE BoK Section</h2>
              <p className="text-sm text-muted-foreground mt-0.5 font-mono">ReliaSuite coverage mapped to the Certified Reliability Engineer Body of Knowledge</p>
            </div>
            <button
              onClick={() => navigate("/training")}
              className="flex items-center gap-1.5 text-sm text-primary hover:underline font-medium"
            >
              CRE Exam Prep <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {BOK_SECTIONS.map(section => {
              const Icon = section.icon;
              return (
                <div key={section.part} className={cn("rounded-xl border p-4 flex flex-col gap-3", section.color)}>
                  <div className="flex items-center gap-2">
                    <Icon className={cn("w-4 h-4 shrink-0", section.labelColor)} />
                    <div>
                      <span className={cn("text-[10px] font-mono font-bold", section.labelColor)}>{section.part}</span>
                      <p className="text-xs font-semibold leading-tight text-foreground">{section.title}</p>
                    </div>
                  </div>

                  {section.tools.length > 0 && (
                    <div className="space-y-1.5">
                      {section.tools.map(tool => (
                        <button
                          key={tool.href}
                          onClick={() => navigate(tool.href)}
                          className="w-full text-left group"
                        >
                          <div className="flex items-center gap-1.5 rounded-md bg-background/70 border border-border/50 px-2 py-1.5 hover:bg-background hover:border-primary/30 transition-all">
                            <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex-1 leading-tight">{tool.label}</span>
                            <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 px-1 leading-tight">{tool.desc}</p>
                        </button>
                      ))}
                    </div>
                  )}

                  {section.gaps.length > 0 && (
                    <div className="space-y-1 mt-auto">
                      <p className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" /> Not yet covered
                      </p>
                      {section.gaps.map(gap => (
                        <p key={gap} className="text-[10px] text-muted-foreground leading-tight pl-1">• {gap}</p>
                      ))}
                    </div>
                  )}

                  {section.tools.length === 0 && section.gaps.length === 0 && (
                    <p className="text-xs text-muted-foreground italic">No tools in this section yet.</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, color, bg }: any) {
  return (
    <Card className="p-6 flex flex-col justify-between border-border/50 bg-card shadow-lg shadow-black/10 hover:-translate-y-1 transition-transform duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground font-mono uppercase tracking-wider">{title}</h3>
        <div className={`p-2 rounded-lg ${bg}`}>
          <Icon className={`w-5 h-5 ${color}`} />
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold tracking-tight text-foreground">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      </div>
    </Card>
  );
}
