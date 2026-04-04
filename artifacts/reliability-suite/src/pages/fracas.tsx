import { useState } from "react";
import { useLocation, useSearch, Link } from "wouter";
import { useListFracasReports } from "@workspace/api-client-react";
import { useFracasMutations } from "@/hooks/use-fracas";
import { Layout } from "@/components/layout";
import { DataTable, ColDef, FilterTab } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { FieldBanner } from "@/components/dfr-dd-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { Plus, AlertCircle, Clock, CheckCircle, Search, FlaskConical, ArrowLeft } from "lucide-react";
import { useSimulate } from "@/hooks/use-simulate";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { ProjectFilter } from "@/components/project-filter";

const TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  borderColor: "hsl(var(--border))",
  borderRadius: "8px",
  fontFamily: "JetBrains Mono",
  fontSize: "12px",
};

function SvgDonut({ data, total }: { data: { label: string; value: number; color: string }[]; total: number }) {
  const size = 120;
  const cx = size / 2;
  const cy = size / 2;
  const r = 44;
  const innerR = 28;
  let startAngle = -Math.PI / 2;

  const arcs = data.map(d => {
    const angle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const ix1 = cx + innerR * Math.cos(startAngle);
    const iy1 = cy + innerR * Math.sin(startAngle);
    const ix2 = cx + innerR * Math.cos(endAngle);
    const iy2 = cy + innerR * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    const path = [
      `M ${x1} ${y1}`,
      `A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${ix2} ${iy2}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix1} ${iy1}`,
      "Z"
    ].join(" ");
    startAngle = endAngle;
    return { ...d, path };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {arcs.map((a, i) => <path key={i} d={a.path} fill={a.color} opacity={0.85} />)}
      <text x={cx} y={cy + 4} textAnchor="middle" fill="hsl(var(--foreground))" fontSize={18} fontWeight={700} fontFamily="JetBrains Mono">{total}</text>
    </svg>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: "bg-red-500/10 text-red-600 border-red-500/20 dark:text-red-400",
    investigating: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400",
    corrective_action: "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400",
    verification: "bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-500",
    closed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold border whitespace-nowrap", styles[status] ?? styles.open)}>
      {status.replace("_", " ")}
    </span>
  );
}

const STATUS_COLORS: Record<string, string> = {
  open: "#ef4444",
  investigating: "#f97316",
  corrective_action: "#3b82f6",
  verification: "#a855f7",
  closed: "#22c55e",
};

type Report = NonNullable<ReturnType<typeof useListFracasReports>["data"]>[number];

const FILTER_TABS: FilterTab[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "Investigating", value: "investigating" },
  { label: "Corrective Action", value: "corrective_action" },
  { label: "Verification", value: "verification" },
  { label: "Closed", value: "closed" },
];

const COLUMNS: ColDef<Report>[] = [
  {
    key: "reportNumber",
    header: "Report #",
    sortValue: r => r.reportNumber ?? "",
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs font-bold text-muted-foreground">{r.reportNumber}</span>,
    headerClassName: "w-28",
  },
  {
    key: "title",
    header: "Title & System",
    sortValue: r => r.title,
    cell: r => (
      <div>
        <div className="font-medium group-hover:text-primary transition-colors">{r.title}</div>
        <div className="text-xs text-muted-foreground mt-0.5 font-mono">{r.system}{r.subsystem ? ` › ${r.subsystem}` : ""}</div>
      </div>
    ),
  },
  {
    key: "severity",
    header: "Severity",
    sortValue: r => r.severity ?? "",
    cell: r => (
      <span className={cn(
        "text-xs font-mono font-bold whitespace-nowrap",
        r.severity === "critical" ? "text-red-500 dark:text-red-400" :
        r.severity === "major" ? "text-amber-500 dark:text-amber-400" : "text-blue-500 dark:text-blue-400"
      )}>
        {r.severity?.toUpperCase()}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortValue: r => r.status ?? "",
    cell: r => <StatusBadge status={r.status} />,
  },
  {
    key: "failureDate",
    header: "Date",
    sortValue: r => r.failureDate ?? "",
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
        {r.failureDate ? format(new Date(r.failureDate), "MMM d, yyyy") : "—"}
      </span>
    ),
  },
  {
    key: "assignedTo",
    header: "Assigned To",
    sortValue: r => r.assignedTo ?? "",
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs text-muted-foreground">{r.assignedTo || "—"}</span>,
  },
];

export default function FracasList() {
  const search = useSearch();
  const projectId = Number(new URLSearchParams(search).get("projectId")) || undefined;
  const [filterProjectId, setFilterProjectId] = useState<number | undefined>(projectId);

  const { data: reports, isLoading } = useListFracasReports(filterProjectId ? { projectId: filterProjectId } as any : undefined);
  const { createReport } = useFracasMutations();
  const simulate = useSimulate("fracas");
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState<any>({
    projectId: filterProjectId || 1, title: "", description: "",
    failureDate: new Date().toISOString().split("T")[0],
    system: "", severity: "minor",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createReport({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: projectId || 1, title: "", description: "", failureDate: new Date().toISOString().split("T")[0], system: "", severity: "minor" });
    if ((result as any)?.id) navigate(`/fracas/${(result as any).id}`);
  };

  const all = reports ?? [];
  const total = all.length;
  const open = all.filter(r => r.status === "open").length;
  const inProgress = all.filter(r => ["investigating", "corrective_action", "verification"].includes(r.status)).length;
  const closed = all.filter(r => r.status === "closed").length;
  const closureRate = total > 0 ? Math.round((closed / total) * 100) : 0;
  const criticalOpen = all.filter(r => r.severity === "critical" && r.status !== "closed").length;

  const statusDist = Object.entries(
    all.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const severityDist = [
    { name: "Critical", value: all.filter(r => r.severity === "critical").length, color: "#ef4444" },
    { name: "Major", value: all.filter(r => r.severity === "major").length, color: "#f97316" },
    { name: "Minor", value: all.filter(r => r.severity === "minor").length, color: "#3b82f6" },
  ].filter(d => d.value > 0);

  const bySystem = Object.entries(
    all.reduce((acc, r) => { const k = r.system || "Unknown"; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {} as Record<string, number>)
  ).map(([system, count]) => ({ system: system.length > 18 ? system.slice(0, 17) + "…" : system, count }))
    .sort((a, b) => b.count - a.count).slice(0, 6);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 pb-12">
        {projectId && (
          <Link href={`/projects/${projectId}`}>
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/8 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium cursor-pointer hover:bg-blue-500/15 transition-colors w-fit">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to project
            </div>
          </Link>
        )}
        <FieldBanner activeHref="/fracas" />
        <PageHeader
          title="FRACAS"
          subtitle={projectId ? "Showing reports for this project" : "Failure Reporting & Corrective Action System"}
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending} className="text-muted-foreground">
                <FlaskConical className="w-4 h-4 mr-1.5" />
                {simulate.isPending ? "Loading…" : "Simulate Data"}
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 shadow-sm">
                  <Plus className="w-4 h-4 mr-2" /> Report Issue
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl">
                <DialogHeader><DialogTitle>New FRACAS Report</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4 mt-2">
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-medium">Title</label>
                    <Input value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="Brief description of the failure" required />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-medium">Description</label>
                    <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Detailed failure description..." required />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-medium">System Affected</label>
                    <Input value={formData.system} onChange={e => setFormData({ ...formData, system: e.target.value })} placeholder="e.g. Landing Gear" required />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-medium">Date of Failure</label>
                    <Input type="date" value={formData.failureDate} onChange={e => setFormData({ ...formData, failureDate: e.target.value })} required />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-medium">Severity</label>
                    <Select value={formData.severity} onValueChange={v => setFormData({ ...formData, severity: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="major">Major</SelectItem>
                        <SelectItem value="minor">Minor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2 pt-2">
                    <Button type="submit" className="w-full">Submit Report</Button>
                  </div>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          }
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            label="Open"
            value={open}
            icon={<AlertCircle className={cn("w-5 h-5", criticalOpen > 0 ? "text-red-500 dark:text-red-400" : "text-muted-foreground")} />}
            valueColor={criticalOpen > 0 ? "text-red-500 dark:text-red-400" : undefined}
            borderColor={criticalOpen > 0 ? "border-red-500/30" : "border-border/30"}
            bgColor={criticalOpen > 0 ? "bg-red-500/5" : "bg-secondary/10"}
            className="text-center items-center"
          />
          <StatCard
            label="In Progress"
            value={inProgress}
            icon={<Search className="w-5 h-5 text-amber-500 dark:text-amber-400" />}
            valueColor="text-amber-500 dark:text-amber-400"
            borderColor="border-amber-500/20"
            bgColor="bg-amber-500/5"
            className="text-center items-center"
          />
          <StatCard
            label="Closed"
            value={closed}
            icon={<CheckCircle className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />}
            valueColor="text-emerald-500 dark:text-emerald-400"
            borderColor="border-emerald-500/20"
            bgColor="bg-emerald-500/5"
            className="text-center items-center"
          />
          <StatCard
            label="Closure Rate"
            value={`${closureRate}%`}
            icon={<Clock className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />}
            valueColor="text-cyan-500 dark:text-cyan-400"
            borderColor="border-cyan-500/20"
            bgColor="bg-cyan-500/5"
            className="text-center items-center"
          />
        </div>

        {/* Analytics charts */}
        {total > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-5 border-border/50 shadow-sm">
              <h3 className="font-semibold text-sm mb-3">Status Distribution</h3>
              <div className="flex items-center gap-4">
                <SvgDonut
                  data={statusDist.map(d => ({ label: d.name, value: d.value, color: STATUS_COLORS[d.name] ?? "#6b7280" }))}
                  total={total}
                />
                <div className="flex-1 space-y-2">
                  {statusDist.map(d => (
                    <div key={d.name} className="flex items-center justify-between text-xs font-mono">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLORS[d.name] ?? "#6b7280" }} />
                        <span className="text-muted-foreground capitalize">{d.name.replace("_", " ")}</span>
                      </span>
                      <span className="font-bold ml-2">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-5 border-border/50 shadow-sm">
              <h3 className="font-semibold text-sm mb-3">Severity Breakdown</h3>
              <div className="flex items-center gap-4">
                <SvgDonut
                  data={severityDist.map(d => ({ label: d.name, value: d.value, color: d.color }))}
                  total={total}
                />
                <div className="flex-1 space-y-2">
                  {severityDist.map(d => (
                    <div key={d.name} className="flex items-center justify-between text-xs font-mono">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                        <span className="text-muted-foreground">{d.name}</span>
                      </span>
                      <span className="font-bold ml-2">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-5 border-border/50 shadow-sm">
              <h3 className="font-semibold text-sm mb-4">Reports by System</h3>
              <div style={{ height: 176 }}>
                <ResponsiveContainer width="100%" height={176}>
                  <BarChart data={bySystem} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" />
                    <YAxis type="category" dataKey="system" tick={{ fontSize: 9, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" width={90} />
                    <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <ProjectFilter value={filterProjectId} onChange={id => { setFilterProjectId(id); setFormData((f: any) => ({ ...f, projectId: id || 1 })); }} />
          {filterProjectId && (
            <button onClick={() => setFilterProjectId(undefined)} className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded border border-border/40 hover:border-border">
              Clear filter
            </button>
          )}
        </div>

        {/* Reports DataTable */}
        <DataTable
          columns={COLUMNS}
          data={all}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search by title, system, or assignee..."
          searchFn={(r, q) => {
            const lq = q.toLowerCase();
            return (
              r.title.toLowerCase().includes(lq) ||
              (r.system ?? "").toLowerCase().includes(lq) ||
              (r.assignedTo ?? "").toLowerCase().includes(lq) ||
              (r.reportNumber ?? "").toLowerCase().includes(lq)
            );
          }}
          filterTabs={FILTER_TABS}
          filterFn={(r, f) => r.status === f}
          onRowClick={r => navigate(`/fracas/${r.id}`)}
          emptyMessage="No failure reports yet. Submit your first FRACAS report."
        />
      </div>
    </Layout>
  );
}
