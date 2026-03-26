import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useGetFracasReport } from "@workspace/api-client-react";
import { useFracasMutations } from "@/hooks/use-fracas";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, ChevronRight, AlertCircle, Search, Wrench, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const LIFECYCLE: { key: string; label: string; icon: React.ElementType; color: string; bg: string }[] = [
  { key: "open", label: "Open", icon: AlertCircle, color: "text-red-400", bg: "bg-red-500/15 border-red-500/30" },
  { key: "investigating", label: "Investigating", icon: Search, color: "text-orange-400", bg: "bg-orange-500/15 border-orange-500/30" },
  { key: "corrective_action", label: "Corrective Action", icon: Wrench, color: "text-blue-400", bg: "bg-blue-500/15 border-blue-500/30" },
  { key: "closed", label: "Closed", icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/30" },
];

function SeverityBadge({ severity }: { severity: string }) {
  const styles: Record<string, string> = {
    critical: "bg-red-500/10 text-red-400 border-red-500/30",
    major: "bg-orange-500/10 text-orange-400 border-orange-500/30",
    minor: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-mono uppercase font-bold border", styles[severity])}>
      {severity}
    </span>
  );
}

export default function FracasDetail() {
  const [, params] = useRoute("/fracas/:id");
  const id = Number(params?.id);
  const { data: report, isLoading } = useGetFracasReport(id, { query: { enabled: !!id } });
  const { updateReport, isUpdating } = useFracasMutations();

  const [form, setForm] = useState<any>(null);

  if (isLoading || !report) return <Layout><div className="p-8 font-mono text-muted-foreground">Loading report...</div></Layout>;

  const current = form ?? report;
  const currentStepIndex = LIFECYCLE.findIndex(s => s.key === current.status);

  const handleSave = () => {
    if (!form) return;
    updateReport({ id, data: form });
  };

  const handleAdvance = () => {
    if (currentStepIndex < LIFECYCLE.length - 1) {
      const nextStatus = LIFECYCLE[currentStepIndex + 1].key;
      const updates: any = { status: nextStatus };
      if (nextStatus === "closed") updates.closedDate = new Date().toISOString().split("T")[0];
      updateReport({ id, data: updates }, { onSuccess: () => setForm(null) });
    }
  };

  const handleRevert = () => {
    if (currentStepIndex > 0) {
      const prevStatus = LIFECYCLE[currentStepIndex - 1].key;
      updateReport({ id, data: { status: prevStatus, closedDate: null } }, { onSuccess: () => setForm(null) });
    }
  };

  const set = (key: string, value: any) => setForm((f: any) => ({ ...(f ?? report), [key]: value }));

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in pb-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Link href="/fracas" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors shrink-0 mt-0.5">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-sm text-muted-foreground">{report.reportNumber}</span>
                <SeverityBadge severity={report.severity} />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-1 leading-tight">{report.title}</h1>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">{report.system}{report.subsystem && ` › ${report.subsystem}`}</p>
            </div>
          </div>
          {form && (
            <Button onClick={handleSave} disabled={isUpdating} className="bg-primary text-primary-foreground shadow-sm self-start sm:shrink-0">
              <Save className="w-4 h-4 mr-2" />{isUpdating ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </div>

        <Card className="p-5 border-border/50 shadow-md">
          <h3 className="text-sm font-semibold mb-4 text-muted-foreground font-mono uppercase tracking-wider">Lifecycle Status</h3>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {LIFECYCLE.map((step, i) => {
              const Icon = step.icon;
              const isActive = i === currentStepIndex;
              const isPast = i < currentStepIndex;
              return (
                <div key={step.key} className="flex items-center gap-1.5 flex-1 min-w-[90px]">
                  <div className={cn(
                    "flex-1 flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-all",
                    isActive ? step.bg : isPast ? "bg-secondary/20 border-border/30" : "bg-transparent border-border/20 opacity-40"
                  )}>
                    <Icon className={cn("w-5 h-5", isActive ? step.color : isPast ? "text-muted-foreground" : "text-muted-foreground/40")} />
                    <span className={cn("text-xs font-mono font-medium text-center", isActive ? step.color : "text-muted-foreground")}>{step.label}</span>
                    {isPast && <span className="text-[10px] text-muted-foreground/60">Done</span>}
                    {isActive && <span className="text-[10px] font-bold uppercase tracking-wider" style={{color: "inherit"}}>Current</span>}
                  </div>
                  {i < LIFECYCLE.length - 1 && (
                    <ChevronRight className={cn("w-4 h-4 flex-shrink-0", i < currentStepIndex ? "text-muted-foreground" : "text-muted-foreground/20")} />
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex gap-3 mt-4">
            {currentStepIndex > 0 && (
              <Button variant="outline" size="sm" onClick={handleRevert} disabled={isUpdating} className="border-border/50">
                <XCircle className="w-3.5 h-3.5 mr-1.5" /> Revert to {LIFECYCLE[currentStepIndex - 1].label}
              </Button>
            )}
            {currentStepIndex < LIFECYCLE.length - 1 && (
              <Button size="sm" onClick={handleAdvance} disabled={isUpdating} className="bg-primary text-primary-foreground">
                Advance to {LIFECYCLE[currentStepIndex + 1].label} <ChevronRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            )}
            {currentStepIndex === LIFECYCLE.length - 1 && (
              <span className="text-sm text-emerald-400 font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Report closed
                {current.closedDate && <span className="text-muted-foreground"> on {format(new Date(current.closedDate), "MMM d, yyyy")}</span>}
              </span>
            )}
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <Card className="p-5 border-border/50 shadow-md">
              <h3 className="font-semibold text-sm mb-4">Failure Information</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm font-mono">
                  <div><span className="text-muted-foreground block text-xs mb-1">Report #</span>{report.reportNumber}</div>
                  <div><span className="text-muted-foreground block text-xs mb-1">Date of Failure</span>
                    {format(new Date(report.failureDate), "MMM d, yyyy")}
                  </div>
                  <div><span className="text-muted-foreground block text-xs mb-1">Severity</span><SeverityBadge severity={report.severity} /></div>
                  <div><span className="text-muted-foreground block text-xs mb-1">Assigned To</span>
                    <Input value={current.assignedTo || ""} onChange={e => set("assignedTo", e.target.value)}
                      placeholder="Engineer name" className="h-7 text-xs bg-background font-mono" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Description</label>
                  <Textarea value={current.description || ""} onChange={e => set("description", e.target.value)}
                    className="text-sm bg-background border-border/50 min-h-[80px]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">System</label>
                    <Input value={current.system || ""} onChange={e => set("system", e.target.value)} className="h-8 text-xs bg-background" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Subsystem</label>
                    <Input value={current.subsystem || ""} onChange={e => set("subsystem", e.target.value)} className="h-8 text-xs bg-background" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Component</label>
                    <Input value={current.component || ""} onChange={e => set("component", e.target.value)} className="h-8 text-xs bg-background" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Failure Mode</label>
                    <Input value={current.failureMode || ""} onChange={e => set("failureMode", e.target.value)} className="h-8 text-xs bg-background" />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="p-5 border-border/50 shadow-md">
              <h3 className="font-semibold text-sm mb-4">Investigation & Corrective Action</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Root Cause Analysis</label>
                  <Textarea
                    value={current.rootCause || ""}
                    onChange={e => set("rootCause", e.target.value)}
                    placeholder="Document findings from investigation..."
                    className="text-sm bg-background border-border/50 min-h-[100px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Corrective Action</label>
                  <Textarea
                    value={current.correctiveAction || ""}
                    onChange={e => set("correctiveAction", e.target.value)}
                    placeholder="Actions taken or planned to prevent recurrence..."
                    className="text-sm bg-background border-border/50 min-h-[100px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Severity</label>
                  <Select value={current.severity} onValueChange={v => set("severity", v)}>
                    <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="major">Major</SelectItem>
                      <SelectItem value="minor">Minor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
