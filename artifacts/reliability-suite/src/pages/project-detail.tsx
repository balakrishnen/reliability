import { useState, useCallback, useRef, useEffect } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetProject, useListLifeDataAnalyses, useListRbdDiagrams, useListFmeaStudies, useListFracasReports } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, LineChart, GitMerge, ShieldAlert, Activity, ChevronRight,
  BarChart3, AlertTriangle, ArrowRight, CheckCircle2, Target, Search,
  Lightbulb, Wrench, FlaskConical, Thermometer, LayoutGrid, Layers,
  GitFork, Sigma, TrendingDown, Zap, TrendingUp,
  Upload, FileText, Trash2, ToggleLeft, ToggleRight, RefreshCw,
  BookOpen, ChevronDown, ChevronUp, Wand2, Printer,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ReliAgentPanel, ReliAgentButton } from "@/components/relii-agent-panel";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

// ─── DfR Roadmap Data ─────────────────────────────────────────────────────────

const DFR_PHASES = [
  {
    num: "1",
    label: "Product Planning",
    sublabel: "Define · Model · Allocate",
    color: "bg-blue-600",
    border: "border-blue-200 dark:border-blue-900/60",
    bg: "bg-blue-50/60 dark:bg-blue-950/20",
    textColor: "text-blue-700 dark:text-blue-300",
    steps: [
      {
        label: "Define Requirements",
        icon: Target,
        desc: "Set MTBF, B10 life, mission profile targets from customer usage data.",
        tools: [],
        note: "Start here: define success before touching hardware.",
      },
      {
        label: "Model the System",
        icon: GitMerge,
        desc: "Reliability Block Diagram — how subsystems combine, where redundancy lives.",
        tools: [{ label: "RBD", href: "/rbd", icon: GitMerge }],
      },
      {
        label: "Validate Feasibility",
        icon: LineChart,
        desc: "Allocate MTBF budgets to subsystems using the RBD model; check targets are achievable.",
        tools: [],
        note: "Weibull Life Data Analysis (V&V) validates allocation with test data.",
      },
    ],
  },
  {
    num: "2",
    label: "Design & Development",
    sublabel: "Identify · Understand · Remove",
    color: "bg-amber-500",
    border: "border-amber-200 dark:border-amber-900/60",
    bg: "bg-amber-50/60 dark:bg-amber-950/20",
    textColor: "text-amber-700 dark:text-amber-300",
    steps: [
      {
        label: "Identify Failure Modes",
        icon: Search,
        desc: "FMEA, FTA, and HALT — find failure modes before they reach the customer.",
        tools: [
          { label: "FMEA", href: "/fmea", icon: ShieldAlert },
          { label: "FTA", href: "/fta", icon: GitFork },
          { label: "HALT", href: "/halt", icon: Zap },
        ],
      },
      {
        label: "Understand Failure Modes",
        icon: Lightbulb,
        desc: "Physics of failure: stress vs. strength, fatigue curves, MTBF prediction from BOM.",
        tools: [
          { label: "Stress-Strength", href: "/stress-strength", icon: Sigma },
          { label: "S-N Curve", href: "/sn-analysis", icon: TrendingDown },
          { label: "Reliability Prediction", href: "/reliability-prediction", icon: BarChart3 },
        ],
      },
      {
        label: "Remove Failure Modes",
        icon: Wrench,
        desc: "Engineering corrective actions: material upgrades, derating, design guidelines.",
        tools: [],
        note: "Track fixes in FRACAS (Phase 4) to close the loop.",
      },
    ],
  },
  {
    num: "3",
    label: "Verification & Validation",
    sublabel: "Plan · Test · Demonstrate",
    color: "bg-teal-600",
    border: "border-teal-200 dark:border-teal-900/60",
    bg: "bg-teal-50/60 dark:bg-teal-950/20",
    textColor: "text-teal-700 dark:text-teal-300",
    steps: [
      {
        label: "Plan Tests",
        icon: LayoutGrid,
        desc: "Sample size, test time, confidence level — decide before committing hardware.",
        tools: [
          { label: "Risk Matrix", href: "/risk-matrix", icon: LayoutGrid },
          { label: "Reliability Demo", href: "/reliability-demo", icon: FlaskConical },
        ],
      },
      {
        label: "Execute Tests",
        icon: FlaskConical,
        desc: "MEOST, ALT, Crow-AMSAA growth tracking, and Weibull fitting of failure data across test cycles.",
        tools: [
          { label: "MEOST", href: "/meost", icon: Layers },
          { label: "ALT — Arrhenius", href: "/alt", icon: Thermometer },
          { label: "Reliability Growth", href: "/reliability-growth", icon: TrendingUp },
          { label: "Life Data Analysis", href: "/life-data", icon: LineChart },
        ],
      },
      {
        label: "Demonstrate Compliance",
        icon: CheckCircle2,
        desc: "Statistically prove MTBF meets Phase 1 targets — time-terminated, binomial, or sequential.",
        tools: [
          { label: "Reliability Demo", href: "/reliability-demo", icon: FlaskConical },
          { label: "ALT — Arrhenius", href: "/alt", icon: Thermometer },
        ],
      },
    ],
  },
  {
    num: "4",
    label: "Field & Deployment",
    sublabel: "Report · Analyze · Correct",
    color: "bg-emerald-600",
    border: "border-emerald-200 dark:border-emerald-900/60",
    bg: "bg-emerald-50/60 dark:bg-emerald-950/20",
    textColor: "text-emerald-700 dark:text-emerald-300",
    steps: [
      {
        label: "Report Failures",
        icon: Activity,
        desc: "Capture every field failure: symptom, conditions, timing, cost impact.",
        tools: [{ label: "FRACAS", href: "/fracas", icon: Activity }],
      },
      {
        label: "Analyze Trends",
        icon: Lightbulb,
        desc: "Root cause, fleet MTTR/MTBF trends, availability impact across installed base.",
        tools: [{ label: "Maintainability", href: "/maintainability", icon: Wrench }],
      },
      {
        label: "Correct & Prevent",
        icon: CheckCircle2,
        desc: "Close the FRACAS loop — verify effectiveness, feed lessons back into next FMEA.",
        tools: [{ label: "FRACAS", href: "/fracas", icon: Activity }],
        note: "Lessons feed back into Phase 1 for the next product generation.",
      },
    ],
  },
];

// ─── SectionCard ──────────────────────────────────────────────────────────────

function SectionCard({
  title, icon: Icon, color, items, onOpen, emptyText, renderRow,
}: {
  title: string;
  icon: React.ElementType;
  color: string;
  items: any[] | undefined;
  onOpen: (id: number) => void;
  emptyText: string;
  renderRow: (item: any) => React.ReactNode;
}) {
  return (
    <Card className="border-border/50 shadow-md overflow-hidden">
      <div className={cn("px-5 py-3 border-b border-border/40 flex items-center gap-2 bg-secondary/20")}>
        <Icon className={cn("w-4 h-4", color)} />
        <h2 className="font-semibold text-sm">{title}</h2>
        <span className="ml-auto text-xs font-mono text-muted-foreground">{items?.length ?? 0} items</span>
      </div>
      {!items || items.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground font-mono text-sm">{emptyText}</div>
      ) : (
        <div className="divide-y divide-border/30">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-5 py-3 hover:bg-secondary/15 transition-colors cursor-pointer group"
              onClick={() => onOpen(item.id)}
            >
              {renderRow(item)}
              <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary/50 ml-auto flex-shrink-0 transition-colors" />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

interface ProjectDocSummary {
  id: number;
  title: string;
  filename: string;
  fileType: string;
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

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const id = Number(params?.id);
  const [, navigate] = useLocation();
  const [agentPanelOpen, setAgentPanelOpen] = useState(false);

  const [docs, setDocs] = useState<ProjectDocSummary[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [wikiPages, setWikiPages] = useState<WikiPage[]>([]);
  const [expandedWiki, setExpandedWiki] = useState<number | null>(null);

  const fetchDocs = useCallback(async () => {
    if (!id) return;
    setLoadingDocs(true);
    try {
      const res = await fetch(`${API_BASE}/knowledge-docs?projectId=${id}`);
      setDocs(await res.json());
    } finally {
      setLoadingDocs(false);
    }
  }, [id]);

  const fetchWikiPages = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/knowledge-wiki?projectId=${id}`);
      if (res.ok) setWikiPages(await res.json());
    } catch { /* silent */ }
  }, [id]);

  const handleRecompile = async (docId: number) => {
    setDocs(d => d.map(doc => doc.id === docId ? { ...doc, compilationStatus: "compiling" } : doc));
    await fetch(`${API_BASE}/knowledge-docs/${docId}/compile`, { method: "POST" });
  };

  // Poll while any doc is compiling or pending
  useEffect(() => {
    const anyActive = docs.some(d => d.compilationStatus === "compiling" || d.compilationStatus === "pending");
    if (!anyActive) return;
    const timer = setInterval(async () => {
      if (!id) return;
      const res = await fetch(`${API_BASE}/knowledge-docs?projectId=${id}`);
      if (!res.ok) return;
      const fresh: ProjectDocSummary[] = await res.json();
      setDocs(fresh);
      const stillActive = fresh.some(d => d.compilationStatus === "compiling" || d.compilationStatus === "pending");
      if (!stillActive) {
        clearInterval(timer);
        fetchWikiPages();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [docs, id, fetchWikiPages]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("projectId", String(id));
      const res = await fetch(`${API_BASE}/knowledge-docs/upload`, { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Upload failed");
      }
      await fetchDocs();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: number) => {
    await fetch(`${API_BASE}/knowledge-docs/${docId}`, { method: "DELETE" });
    setDocs(d => d.filter(doc => doc.id !== docId));
  };

  const handleToggle = async (docId: number, isActive: boolean) => {
    await fetch(`${API_BASE}/knowledge-docs/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    setDocs(d => d.map(doc => doc.id === docId ? { ...doc, isActive } : doc));
  };

  useEffect(() => {
    fetchDocs();
    fetchWikiPages();
  }, [fetchDocs, fetchWikiPages]);

  const { data: project, isLoading } = useGetProject(id, { query: { enabled: !!id } });
  const { data: analyses } = useListLifeDataAnalyses({ projectId: id } as any);
  const { data: rbds } = useListRbdDiagrams({ projectId: id } as any);
  const { data: fmeas } = useListFmeaStudies({ projectId: id } as any);
  const { data: fracas } = useListFracasReports({ projectId: id } as any);

  if (isLoading || !project) return <Layout><div className="p-8 font-mono text-muted-foreground">Loading project...</div></Layout>;

  const totalItems = (analyses?.length || 0) + (rbds?.length || 0) + (fmeas?.length || 0) + (fracas?.length || 0);
  const openFracas = fracas?.filter(f => f.status === "open").length || 0;
  const criticalFracas = fracas?.filter(f => f.severity === "critical").length || 0;

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 pb-20">

        {/* ── Header ── */}
        <div className="flex items-start gap-4">
          <Link href="/projects" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors mt-1">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{project.name}</h1>
            {project.description && (
              <p className="text-muted-foreground font-mono text-sm mt-1">{project.description}</p>
            )}
            <p className="text-xs text-muted-foreground font-mono mt-1">
              Created {format(new Date(project.createdAt), "MMM d, yyyy")} · {totalItems} analyses
            </p>
          </div>
          <div className="flex items-center gap-2 mt-1 shrink-0">
            <Link
              href={`/projects/${id}/report`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow transition-colors"
              title="Generate the full project storyboard report — printable / save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              Generate Report
            </Link>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {project.status}
            </span>
          </div>
        </div>

        {/* ── DfR Lifecycle Roadmap ── */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold">Reliability Engineering Roadmap</h2>
            <Badge variant="outline" className="text-[10px]">4-Phase DfR</Badge>
            <span className="text-xs text-muted-foreground ml-1">— follow this flow to build a reliable {project.name.toLowerCase()}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
            {DFR_PHASES.map((phase, pi) => (
              <div key={phase.num} className="flex items-stretch gap-0">
                <div className={cn("rounded-xl border flex-1 overflow-hidden", phase.border, phase.bg)}>
                  <div className={cn("px-4 py-3 text-white", phase.color)}>
                    <p className="text-[9px] font-mono uppercase tracking-widest opacity-80">Phase {phase.num}</p>
                    <p className="text-sm font-bold leading-tight">{phase.label}</p>
                    <p className="text-[10px] opacity-75 mt-0.5">{phase.sublabel}</p>
                  </div>
                  <div className="p-3 space-y-2.5">
                    {phase.steps.map((step, si) => {
                      const StepIcon = step.icon;
                      return (
                        <div key={si} className="bg-background/70 rounded-lg p-2.5 border border-border/40 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className={cn("w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 text-white", phase.color)}>
                              {si + 1}
                            </span>
                            <span className={cn("text-[11px] font-bold leading-tight", phase.textColor)}>{step.label}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug">{step.desc}</p>
                          {step.tools.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {step.tools.map(tool => {
                                const TIcon = tool.icon;
                                const toolHref = `${tool.href}?projectId=${id}`;
                                return (
                                  <Link key={tool.href} href={toolHref}>
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-background border border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-all cursor-pointer">
                                      <TIcon className="w-2.5 h-2.5 opacity-70" />
                                      {tool.label}
                                      <ArrowRight className="w-2 h-2 opacity-30" />
                                    </span>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                          {"note" in step && step.note && (
                            <p className="text-[9px] text-muted-foreground italic">{step.note}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {pi < DFR_PHASES.length - 1 && (
                  <div className="hidden lg:flex items-center justify-center w-6 shrink-0">
                    <ArrowRight className="w-4 h-4 text-muted-foreground/30" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── Summary Stats ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Life Data", value: analyses?.length || 0, icon: LineChart, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
            { label: "RBD Diagrams", value: rbds?.length || 0, icon: GitMerge, color: "text-blue-500", bg: "bg-blue-500/10 border-blue-500/20" },
            { label: "FMEA Studies", value: fmeas?.length || 0, icon: ShieldAlert, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
            { label: "FRACAS Reports", value: fracas?.length || 0, icon: Activity, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className={cn("p-4 border", bg, "shadow-sm")}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn("w-4 h-4", color)} />
                <span className="text-xs text-muted-foreground font-mono">{label}</span>
              </div>
              <div className="text-2xl font-bold tracking-tight">{value}</div>
            </Card>
          ))}
        </div>

        {/* ── Alerts ── */}
        {(openFracas > 0 || criticalFracas > 0) && (
          <Card className="flex items-center gap-3 p-4 border-amber-500/30 bg-amber-500/5">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div className="text-sm">
              {criticalFracas > 0 && <span className="text-red-400 font-medium mr-3">{criticalFracas} critical failure report{criticalFracas > 1 ? "s" : ""}</span>}
              {openFracas > 0 && <span className="text-amber-400">{openFracas} open FRACAS report{openFracas > 1 ? "s" : ""} require action</span>}
            </div>
          </Card>
        )}

        {/* ── Project Documents ── */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold">Project Documents</p>
              <p className="text-xs text-muted-foreground mt-0.5">Uploaded docs are injected into ReliAgent's context for this project.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={handleUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors",
                  uploading
                    ? "opacity-50 cursor-not-allowed bg-muted border-border text-muted-foreground"
                    : "bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                )}
              >
                {uploading ? (
                  <><RefreshCw className="w-3 h-3 animate-spin" /> Uploading…</>
                ) : (
                  <><Upload className="w-3 h-3" /> Upload</>
                )}
              </button>
            </div>
          </div>

          {uploadError && (
            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="flex-1">{uploadError}</span>
            </div>
          )}

          {loadingDocs ? (
            <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading…
            </div>
          ) : docs.length === 0 ? (
            <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground/60 border border-dashed border-border/40 rounded-lg px-3">
              <FileText className="w-4 h-4 shrink-0" />
              No documents yet. Upload a spec sheet, test report, or standard to give ReliAgent project-specific context.
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {docs.map(doc => (
                <div key={doc.id} className="flex items-center gap-3 py-2.5">
                  <FileText className={cn("w-4 h-4 shrink-0", doc.isActive ? "text-blue-400" : "text-muted-foreground/40")} />
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-xs font-medium truncate", !doc.isActive && "text-muted-foreground/50")}>{doc.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[11px] text-muted-foreground font-mono">{formatBytes(doc.fileSizeBytes)} · {doc.fileType.toUpperCase()}</p>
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
                      onClick={() => handleRecompile(doc.id)}
                      title="Recompile to wiki"
                      className="text-muted-foreground hover:text-blue-500 transition-colors"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleToggle(doc.id, !doc.isActive)}
                    title={doc.isActive ? "Disable" : "Enable"}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {doc.isActive
                      ? <ToggleRight className="w-4 h-4 text-blue-500" />
                      : <ToggleLeft className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── Knowledge Wiki ── */}
        {wikiPages.length > 0 && (
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              <p className="text-sm font-semibold">Knowledge Wiki</p>
              <span className="ml-1 text-[11px] font-mono text-muted-foreground">{wikiPages.length} compiled pages</span>
              <span className="ml-auto text-[10px] text-muted-foreground/60">Used by ReliAgent for structured context</span>
            </div>
            <div className="divide-y divide-border/30">
              {wikiPages.map(page => (
                <div key={page.id} className="py-2.5">
                  <button
                    className="w-full flex items-center gap-2 text-left group"
                    onClick={() => setExpandedWiki(expandedWiki === page.id ? null : page.id)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">{page.title}</p>
                      {page.tags && page.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {page.tags.map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {expandedWiki === page.id
                      ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                  </button>
                  {expandedWiki === page.id && (
                    <div className="mt-2 pl-0">
                      <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto bg-secondary/20 rounded-lg p-3 border border-border/40">
                        {page.content}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* ── Detail Sections ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SectionCard
            title="Life Data Analyses"
            icon={LineChart}
            color="text-cyan-400"
            items={analyses}
            onOpen={(id) => navigate(`/life-data/${id}`)}
            emptyText="No analyses in this project."
            renderRow={(item) => (
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground truncate">{item.name}</div>
                <div className="text-xs text-muted-foreground font-mono capitalize mt-0.5">
                  {item.distributionType} · {item.estimationMethod?.toUpperCase()} · {item.dataPointsCount} pts
                  {item.mttf && <span className="ml-2 text-cyan-400/80">MTTF: {item.mttf.toFixed(0)}h</span>}
                </div>
              </div>
            )}
          />

          <SectionCard
            title="Reliability Block Diagrams"
            icon={GitMerge}
            color="text-blue-500"
            items={rbds}
            onOpen={(id) => navigate(`/rbd/${id}`)}
            emptyText="No RBDs in this project."
            renderRow={(item) => (
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground truncate">{item.name}</div>
                <div className="text-xs text-muted-foreground font-mono mt-0.5">
                  {item.blockCount} blocks
                  {item.systemReliability && <span className="ml-2 text-blue-500/80">R(t): {(item.systemReliability * 100).toFixed(2)}%</span>}
                  {item.systemMttf && <span className="ml-2">MTTF: {item.systemMttf.toFixed(0)}h</span>}
                </div>
              </div>
            )}
          />

          <SectionCard
            title="FMEA Studies"
            icon={ShieldAlert}
            color="text-amber-400"
            items={fmeas}
            onOpen={(id) => navigate(`/fmea/${id}`)}
            emptyText="No FMEA studies in this project."
            renderRow={(item) => (
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground truncate">{item.name}</div>
                <div className="text-xs text-muted-foreground font-mono mt-0.5">
                  {item.systemName} · Rev {item.revision} · {item.failureModeCount} modes
                  {item.highRpnCount > 0 && <span className="ml-2 text-red-400 font-medium">{item.highRpnCount} high RPN</span>}
                </div>
              </div>
            )}
          />

          <SectionCard
            title="FRACAS Reports"
            icon={Activity}
            color="text-red-400"
            items={fracas}
            onOpen={(id) => navigate(`/fracas/${id}`)}
            emptyText="No failure reports in this project."
            renderRow={(item) => (
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{item.reportNumber}</span>
                  <span className={cn(
                    "text-[10px] font-mono uppercase font-bold",
                    item.severity === "critical" ? "text-red-400" : item.severity === "major" ? "text-amber-400" : "text-blue-400"
                  )}>{item.severity}</span>
                </div>
                <div className="font-medium text-sm text-foreground truncate">{item.title}</div>
                <div className="text-xs text-muted-foreground font-mono mt-0.5">{item.system}</div>
              </div>
            )}
          />
        </div>
      </div>

      <ReliAgentButton onClick={() => setAgentPanelOpen(true)} />
      <ReliAgentPanel
        projectId={id}
        isOpen={agentPanelOpen}
        onClose={() => setAgentPanelOpen(false)}
      />
    </Layout>
  );
}
