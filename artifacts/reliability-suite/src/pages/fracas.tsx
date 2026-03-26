import { useState } from "react";
import { useLocation } from "wouter";
import { useListFracasReports } from "@workspace/api-client-react";
import { useFracasMutations } from "@/hooks/use-fracas";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { Plus, ChevronRight, AlertCircle, Clock, CheckCircle, Search } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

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
    open: "bg-red-500/10 text-red-400 border-red-500/20",
    investigating: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    corrective_action: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    verification: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    closed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold border", styles[status] ?? styles.open)}>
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

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  major: "#f97316",
  minor: "#3b82f6",
};

export default function FracasList() {
  const { data: reports, isLoading } = useListFracasReports();
  const { createReport } = useFracasMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [formData, setFormData] = useState<any>({
    projectId: 1, title: "", description: "",
    failureDate: new Date().toISOString().split("T")[0],
    system: "", severity: "minor",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createReport({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: 1, title: "", description: "", failureDate: new Date().toISOString().split("T")[0], system: "", severity: "minor" });
    if ((result as any)?.id) navigate(`/fracas/${(result as any).id}`);
  };

  const all = reports ?? [];
  const filtered = filterStatus === "all" ? all : all.filter(r => r.status === filterStatus);

  // Metrics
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

  // Group by system for bar chart
  const bySystem = Object.entries(
    all.reduce((acc, r) => { const k = r.system || "Unknown"; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {} as Record<string, number>)
  ).map(([system, count]) => ({ system: system.length > 18 ? system.slice(0, 17) + "…" : system, count }))
    .sort((a, b) => b.count - a.count).slice(0, 6);

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 pb-12">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">FRACAS</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">Failure Reporting & Corrective Action System</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4 mr-2" /> Report Issue
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl bg-card border-border">
              <DialogHeader><DialogTitle>New FRACAS Report</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4 mt-2">
                <div className="space-y-2 col-span-2">
                  <label className="text-xs">Title</label>
                  <Input value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-xs">Description</label>
                  <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">System Affected</label>
                  <Input value={formData.system} onChange={e => setFormData({ ...formData, system: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">Date of Failure</label>
                  <Input type="date" value={formData.failureDate} onChange={e => setFormData({ ...formData, failureDate: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">Severity</label>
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

        {/* Metrics strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className={cn("p-4 border text-center", criticalOpen > 0 ? "border-red-500/30 bg-red-500/5" : "border-border/30 bg-secondary/10")}>
            <AlertCircle className={cn("w-5 h-5 mx-auto mb-1", criticalOpen > 0 ? "text-red-400" : "text-muted-foreground")} />
            <div className={cn("text-2xl font-bold font-mono", criticalOpen > 0 ? "text-red-400" : "text-foreground")}>{open}</div>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mt-0.5">Open</div>
          </Card>
          <Card className="p-4 border border-orange-500/20 bg-orange-500/5 text-center">
            <Search className="w-5 h-5 mx-auto mb-1 text-orange-400" />
            <div className="text-2xl font-bold font-mono text-orange-400">{inProgress}</div>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mt-0.5">In Progress</div>
          </Card>
          <Card className="p-4 border border-emerald-500/20 bg-emerald-500/5 text-center">
            <CheckCircle className="w-5 h-5 mx-auto mb-1 text-emerald-400" />
            <div className="text-2xl font-bold font-mono text-emerald-400">{closed}</div>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mt-0.5">Closed</div>
          </Card>
          <Card className="p-4 border border-cyan-500/20 bg-cyan-500/5 text-center">
            <Clock className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
            <div className="text-2xl font-bold font-mono text-cyan-400">{closureRate}%</div>
            <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider mt-0.5">Closure Rate</div>
          </Card>
        </div>

        {/* Analytics charts */}
        {total > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Status donut */}
            <Card className="p-5 border-border/50 shadow-md">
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

            {/* Severity breakdown */}
            <Card className="p-5 border-border/50 shadow-md">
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

            {/* Reports by system */}
            <Card className="p-5 border-border/50 shadow-md">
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

        {/* Filter bar */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider mr-2">Filter:</span>
          {["all", "open", "investigating", "corrective_action", "closed"].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={cn(
                "px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border transition-colors",
                filterStatus === s
                  ? "bg-primary/20 text-primary border-primary/30"
                  : "bg-secondary/20 text-muted-foreground border-border/30 hover:border-border"
              )}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>

        {/* Reports table */}
        <Card className="border-border/50 shadow-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead className="w-32 font-mono text-xs">Report #</TableHead>
                <TableHead className="font-mono text-xs">Title & System</TableHead>
                <TableHead className="font-mono text-xs">Severity</TableHead>
                <TableHead className="font-mono text-xs">Status</TableHead>
                <TableHead className="font-mono text-xs">Date</TableHead>
                <TableHead className="font-mono text-xs">Assigned To</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground font-mono">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground font-mono">No reports found.</TableCell></TableRow>
              ) : (
                filtered.map(item => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-secondary/20 cursor-pointer group"
                    onClick={() => navigate(`/fracas/${item.id}`)}
                  >
                    <TableCell className="font-mono text-xs font-bold text-muted-foreground">{item.reportNumber}</TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground group-hover:text-primary transition-colors">{item.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 font-mono">{item.system}{item.subsystem ? ` › ${item.subsystem}` : ""}</div>
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "text-xs font-mono font-bold",
                        item.severity === "critical" ? "text-red-400" :
                        item.severity === "major" ? "text-orange-400" : "text-blue-400"
                      )}>
                        {item.severity?.toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell><StatusBadge status={item.status} /></TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item.failureDate ? format(new Date(item.failureDate), "MMM d, yyyy") : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{item.assignedTo || "—"}</TableCell>
                    <TableCell>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary/60 transition-colors" />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </Layout>
  );
}
