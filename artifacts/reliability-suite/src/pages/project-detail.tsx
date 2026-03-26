import { useRoute, Link, useLocation } from "wouter";
import { useGetProject, useListLifeDataAnalyses, useListRbdDiagrams, useListFmeaStudies, useListFracasReports } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { ArrowLeft, LineChart, GitMerge, ShieldAlert, Activity, ChevronRight, BarChart3, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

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

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const id = Number(params?.id);
  const [, navigate] = useLocation();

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
      <div className="space-y-6 animate-in fade-in duration-500 pb-20">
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
              Created {format(new Date(project.createdAt), "MMM d, yyyy")} · {totalItems} total items
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-1">
            {project.status}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Life Data", value: analyses?.length || 0, icon: LineChart, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
            { label: "RBD Diagrams", value: rbds?.length || 0, icon: GitMerge, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
            { label: "FMEA Studies", value: fmeas?.length || 0, icon: ShieldAlert, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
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

        {(openFracas > 0 || criticalFracas > 0) && (
          <Card className="flex items-center gap-3 p-4 border-orange-500/30 bg-orange-500/5">
            <AlertTriangle className="w-5 h-5 text-orange-400 flex-shrink-0" />
            <div className="text-sm">
              {criticalFracas > 0 && <span className="text-red-400 font-medium mr-3">{criticalFracas} critical failure report{criticalFracas > 1 ? "s" : ""}</span>}
              {openFracas > 0 && <span className="text-orange-400">{openFracas} open FRACAS report{openFracas > 1 ? "s" : ""} require action</span>}
            </div>
          </Card>
        )}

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
            color="text-violet-400"
            items={rbds}
            onOpen={(id) => navigate(`/rbd/${id}`)}
            emptyText="No RBDs in this project."
            renderRow={(item) => (
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground truncate">{item.name}</div>
                <div className="text-xs text-muted-foreground font-mono mt-0.5">
                  {item.blockCount} blocks
                  {item.systemReliability && <span className="ml-2 text-violet-400/80">R(t): {(item.systemReliability * 100).toFixed(2)}%</span>}
                  {item.systemMttf && <span className="ml-2">MTTF: {item.systemMttf.toFixed(0)}h</span>}
                </div>
              </div>
            )}
          />

          <SectionCard
            title="FMEA Studies"
            icon={ShieldAlert}
            color="text-orange-400"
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
                    item.severity === "critical" ? "text-red-400" : item.severity === "major" ? "text-orange-400" : "text-blue-400"
                  )}>{item.severity}</span>
                </div>
                <div className="font-medium text-sm text-foreground truncate">{item.title}</div>
                <div className="text-xs text-muted-foreground font-mono mt-0.5">{item.system}</div>
              </div>
            )}
          />
        </div>
      </div>
    </Layout>
  );
}
