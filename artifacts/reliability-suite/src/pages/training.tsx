import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen, Download, ExternalLink, FileText, Presentation,
  LineChart, GitMerge, ShieldAlert, Activity, TrendingDown,
  CheckCircle2, Clock, ChevronRight, GraduationCap, Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface Lesson {
  title: string;
  duration: string;
  done?: boolean;
}

interface Module {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  lessons: Lesson[];
  toolHref: string;
  resources: { label: string; resourceId: string; type: "pdf" | "pptx" }[];
  description: string;
}

const MODULES: Module[] = [
  {
    id: "dfr",
    title: "Design for Reliability Basics",
    subtitle: "Foundation course",
    icon: GraduationCap,
    color: "text-primary bg-primary/10",
    level: "Beginner",
    duration: "3 h 20 min",
    description:
      "Understand the core principles of reliability engineering — from failure physics to reliability growth, system design, and the reliability lifecycle used in aerospace, automotive, and industrial applications.",
    toolHref: "/",
    resources: [
      { label: "Course Slides (PPTX)", resourceId: "dfr-basics", type: "pptx" },
    ],
    lessons: [
      { title: "What is Reliability?", duration: "12 min", done: true },
      { title: "Failure Modes & Mechanisms", duration: "18 min", done: true },
      { title: "Reliability Lifecycle & FRACAS", duration: "22 min" },
      { title: "Reliability Block Diagrams Overview", duration: "20 min" },
      { title: "FMEA Fundamentals", duration: "25 min" },
      { title: "Life Data & Distribution Fitting", duration: "28 min" },
      { title: "Accelerated Life Testing (ALT)", duration: "22 min" },
      { title: "Reliability Growth (Crow-AMSAA)", duration: "20 min" },
      { title: "System Safety & MIL-STD-882E", duration: "18 min" },
    ],
  },
  {
    id: "lda",
    title: "Life Data Analysis",
    subtitle: "Weibull & distribution fitting",
    icon: LineChart,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
    level: "Intermediate",
    duration: "2 h 10 min",
    description:
      "Master Weibull, Lognormal, and Exponential distribution fitting using Maximum Likelihood Estimation (MLE) and rank regression. Learn to compute MTTF, R(t), h(t), and build probability plots.",
    toolHref: "/life-data",
    resources: [
      { label: "Weibull++ Quick Reference", resourceId: "qt-weibull", type: "pdf" },
    ],
    lessons: [
      { title: "Probability Distributions in Reliability", duration: "15 min", done: true },
      { title: "Weibull Distribution Deep Dive", duration: "22 min", done: true },
      { title: "MLE vs Rank Regression", duration: "18 min" },
      { title: "Reading Probability Plots", duration: "15 min" },
      { title: "Confidence Bounds", duration: "12 min" },
      { title: "Competing Failure Modes", duration: "14 min" },
      { title: "Hands-on: Fitting Real Failure Data", duration: "25 min" },
    ],
  },
  {
    id: "rbd",
    title: "Reliability Block Diagrams",
    subtitle: "System-level reliability modeling",
    icon: GitMerge,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    level: "Intermediate",
    duration: "1 h 45 min",
    description:
      "Model complex systems as series, parallel, k-of-n, and bridge configurations. Compute system reliability R(t) and MTTF, identify critical components, and visualise reliability allocation.",
    toolHref: "/rbd",
    resources: [
      { label: "BlockSim Quick Reference", resourceId: "qt-blocksim", type: "pdf" },
    ],
    lessons: [
      { title: "Series vs. Parallel Configurations", duration: "14 min" },
      { title: "k-of-n Redundancy", duration: "12 min" },
      { title: "Component Importance Measures", duration: "18 min" },
      { title: "Building an RBD in ReliaSuite", duration: "20 min" },
      { title: "System MTTF Calculation", duration: "16 min" },
      { title: "Reliability Allocation", duration: "15 min" },
      { title: "Case Study: Aircraft Hydraulic System", duration: "20 min" },
    ],
  },
  {
    id: "fmea",
    title: "Failure Mode & Effects Analysis",
    subtitle: "FMEA / DFMEA / PFMEA",
    icon: ShieldAlert,
    color: "text-red-600 bg-red-50 dark:bg-red-950/40",
    level: "Intermediate",
    duration: "2 h 05 min",
    description:
      "Conduct systematic FMEAs to identify failure modes, assess severity, occurrence, and detection (SOD), calculate RPN, and prioritise corrective actions — aligned with AIAG & VDA FMEA standards.",
    toolHref: "/fmea",
    resources: [
      { label: "XFMEA / RCM Quick Reference", resourceId: "qt-xfmea", type: "pdf" },
    ],
    lessons: [
      { title: "FMEA Purpose & Standards", duration: "12 min" },
      { title: "Severity, Occurrence, Detection Ratings", duration: "18 min" },
      { title: "RPN Calculation & Limitations", duration: "14 min" },
      { title: "AIAG-VDA FMEA 5-Step Approach", duration: "20 min" },
      { title: "DFMEA vs PFMEA vs FMECA", duration: "16 min" },
      { title: "Hands-on: Building an FMEA Worksheet", duration: "25 min" },
      { title: "Action Priority vs RPN", duration: "12 min" },
      { title: "Functional vs Failure-Based FMEA", duration: "14 min" },
    ],
  },
  {
    id: "fracas",
    title: "FRACAS",
    subtitle: "Failure Reporting & Corrective Action",
    icon: Activity,
    color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40",
    level: "Beginner",
    duration: "1 h 20 min",
    description:
      "Implement a closed-loop failure reporting process. Learn how to capture, triage, investigate, and resolve field failures efficiently to drive reliability growth across the product lifecycle.",
    toolHref: "/fracas",
    resources: [],
    lessons: [
      { title: "FRACAS Fundamentals", duration: "14 min" },
      { title: "Failure Report Lifecycle", duration: "12 min" },
      { title: "Root Cause Analysis Methods", duration: "20 min" },
      { title: "8D Problem Solving", duration: "18 min" },
      { title: "Corrective & Preventive Actions (CAPA)", duration: "15 min" },
      { title: "Trend Analysis & Reliability Growth", duration: "16 min" },
      { title: "Using ReliaSuite FRACAS Module", duration: "18 min" },
    ],
  },
  {
    id: "sn",
    title: "S-N Curve Analysis",
    subtitle: "Fatigue life — Wöhler curves",
    icon: TrendingDown,
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
    level: "Advanced",
    duration: "2 h 30 min",
    description:
      "Fit Wöhler (S-N) curves to fatigue test data using maximum likelihood methods from the pylife library. Estimate the endurance limit, fatigue slope k, and characteristic fatigue life N_D for structural components.",
    toolHref: "/sn-analysis",
    resources: [],
    lessons: [
      { title: "Fatigue Failure Mechanisms", duration: "16 min" },
      { title: "S-N Curve Shape & Parameters", duration: "18 min" },
      { title: "Wöhler Curve Fitting Methods", duration: "22 min" },
      { title: "Statistical Scatter in Fatigue Data", duration: "20 min" },
      { title: "Endurance Limit & Run-outs", duration: "16 min" },
      { title: "Mean Stress Correction (Goodman/Gerber)", duration: "18 min" },
      { title: "Miner's Rule & Damage Accumulation", duration: "20 min" },
      { title: "Hands-on: Fitting SAE 4340 Data", duration: "22 min" },
      { title: "pylife Integration in ReliaSuite", duration: "18 min" },
    ],
  },
];

const LEVEL_COLOR: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  Intermediate: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
  Advanced: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400",
};

function DownloadButton({ resourceId, label, type }: { resourceId: string; label: string; type: "pdf" | "pptx" }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/training/download/${resourceId}`);
      if (!resp.ok) throw new Error("Download failed");
      const blob = await resp.blob();
      const ext = type === "pdf" ? ".pdf" : ".pptx";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${label}${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Could not download the file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleDownload} disabled={loading} className="gap-1.5 text-xs">
      {type === "pdf" ? <FileText className="w-3.5 h-3.5" /> : <Presentation className="w-3.5 h-3.5" />}
      {loading ? "Downloading…" : label}
      <Download className="w-3 h-3 ml-0.5 opacity-60" />
    </Button>
  );
}

function ModuleCard({ mod, onClick }: { mod: Module; onClick: () => void }) {
  const done = mod.lessons.filter(l => l.done).length;
  const pct = Math.round((done / mod.lessons.length) * 100);
  const Icon = mod.icon;

  return (
    <Card
      className="group cursor-pointer hover:shadow-md transition-all duration-200 border-border/60 hover:border-primary/30"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", mod.color)}>
            <Icon className="w-5 h-5" />
          </div>
          <Badge variant="secondary" className={cn("text-[10px] font-mono shrink-0 mt-0.5", LEVEL_COLOR[mod.level])}>
            {mod.level}
          </Badge>
        </div>
        <div className="mt-3">
          <h3 className="font-semibold text-sm leading-tight group-hover:text-primary transition-colors">{mod.title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{mod.subtitle}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{mod.description}</p>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>{done}/{mod.lessons.length} lessons</span>
            <span>{pct}%</span>
          </div>
          <Progress value={pct} className="h-1.5" />
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Clock className="w-3 h-3" />
            {mod.duration}
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      </CardContent>
    </Card>
  );
}

function ModuleDetail({ mod, onBack }: { mod: Module; onBack: () => void }) {
  const [, navigate] = useLocation();
  const Icon = mod.icon;
  const done = mod.lessons.filter(l => l.done).length;
  const pct = Math.round((done / mod.lessons.length) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground -ml-2">
          ← Back to Training
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center shrink-0", mod.color)}>
          <Icon className="w-7 h-7" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{mod.title}</h1>
            <Badge variant="secondary" className={cn("text-[10px] font-mono", LEVEL_COLOR[mod.level])}>
              {mod.level}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">{mod.description}</p>
          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{mod.duration}</span>
            <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" />{mod.lessons.length} lessons</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" />{done} completed</span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>Course progress</span>
          <span>{pct}%</span>
        </div>
        <Progress value={pct} className="h-2" />
      </div>

      <div className="flex flex-wrap gap-2">
        {mod.toolHref !== "/" && (
          <Button size="sm" onClick={() => navigate(mod.toolHref)} className="gap-1.5">
            <ExternalLink className="w-4 h-4" /> Open {mod.title.split(" ")[0]} Tool
          </Button>
        )}
        {mod.resources.map(r => (
          <DownloadButton key={r.resourceId} resourceId={r.resourceId} label={r.label} type={r.type} />
        ))}
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider font-mono">Lessons</h2>
        <div className="space-y-1.5">
          {mod.lessons.map((lesson, idx) => (
            <div
              key={idx}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg border transition-colors",
                lesson.done
                  ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50"
                  : "bg-card border-border/50 hover:border-border"
              )}
            >
              <div className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-mono font-bold",
                lesson.done
                  ? "bg-emerald-500 text-white"
                  : "bg-secondary text-muted-foreground"
              )}>
                {lesson.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
              </div>
              <span className={cn("flex-1 text-sm", lesson.done && "text-muted-foreground line-through")}>{lesson.title}</span>
              <span className="text-xs text-muted-foreground font-mono shrink-0">{lesson.duration}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Training() {
  const [selected, setSelected] = useState<Module | null>(null);
  const [tab, setTab] = useState("all");

  const totalLessons = MODULES.reduce((s, m) => s + m.lessons.length, 0);
  const completedLessons = MODULES.reduce((s, m) => s + m.lessons.filter(l => l.done).length, 0);
  const overallPct = Math.round((completedLessons / totalLessons) * 100);

  const filtered = tab === "all" ? MODULES : MODULES.filter(m => m.level.toLowerCase() === tab);

  if (selected) {
    return (
      <Layout>
        <div className="max-w-3xl animate-in fade-in duration-500">
          <ModuleDetail mod={selected} onBack={() => setSelected(null)} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 pb-12">
        <PageHeader
          title="Training"
          subtitle="Reliability engineering courses & quick reference materials"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="col-span-1 sm:col-span-2 p-5 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <Star className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono uppercase tracking-widest text-primary mb-1">Overall Progress</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold">{overallPct}%</span>
                  <span className="text-sm text-muted-foreground">{completedLessons} / {totalLessons} lessons</span>
                </div>
                <Progress value={overallPct} className="h-2 mt-3" />
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">Quick Downloads</p>
            <div className="space-y-2">
              <DownloadButton resourceId="dfr-basics" label="DfR Basics Slides" type="pptx" />
              <DownloadButton resourceId="qt-weibull" label="Weibull++ QR" type="pdf" />
              <DownloadButton resourceId="qt-blocksim" label="BlockSim QR" type="pdf" />
              <DownloadButton resourceId="qt-xfmea" label="XFMEA QR" type="pdf" />
            </div>
          </Card>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="all">All Courses</TabsTrigger>
            <TabsTrigger value="beginner">Beginner</TabsTrigger>
            <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(mod => (
                <ModuleCard key={mod.id} mod={mod} onClick={() => setSelected(mod)} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
