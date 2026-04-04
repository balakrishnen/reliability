import { useState } from "react";
import { useLocation, useSearch, Link } from "wouter";
import { useListLifeDataAnalyses } from "@workspace/api-client-react";
import { useLifeDataMutations } from "@/hooks/use-life-data";
import { Layout } from "@/components/layout";
import { DataTable, ColDef } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FlaskConical, ArrowLeft } from "lucide-react";
import { VVBanner } from "@/components/dfr-dd-banner";
import { format } from "date-fns";
import { useSimulate } from "@/hooks/use-simulate";
import { ProjectFilter } from "@/components/project-filter";

type Analysis = NonNullable<ReturnType<typeof useListLifeDataAnalyses>["data"]>[number];

const COLUMNS: ColDef<Analysis>[] = [
  {
    key: "name",
    header: "Name",
    sortValue: r => r.name,
    cell: r => <span className="font-medium group-hover:text-primary transition-colors">{r.name}</span>,
  },
  {
    key: "distributionType",
    header: "Distribution",
    sortValue: r => r.distributionType,
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs capitalize">{r.distributionType}</span>,
  },
  {
    key: "estimationMethod",
    header: "Method",
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs uppercase">{r.estimationMethod}</span>,
  },
  {
    key: "dataPointCount",
    header: "Points",
    sortValue: r => r.dataPointCount ?? 0,
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs">{r.dataPointCount ?? 0}</span>,
  },
  {
    key: "mttf",
    header: "MTTF",
    sortValue: r => r.mttf ?? 0,
    cell: r => (
      <span className="font-mono text-xs text-primary font-semibold">
        {r.mttf ? r.mttf.toFixed(2) : "--"}
      </span>
    ),
  },
  {
    key: "updatedAt",
    header: "Updated",
    sortValue: r => r.updatedAt,
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs text-muted-foreground">{format(new Date(r.updatedAt), "yyyy-MM-dd")}</span>,
  },
];

export default function LifeData() {
  const search = useSearch();
  const projectId = Number(new URLSearchParams(search).get("projectId")) || undefined;
  const [filterProjectId, setFilterProjectId] = useState<number | undefined>(projectId);

  const { data: analyses, isLoading } = useListLifeDataAnalyses(filterProjectId ? { projectId: filterProjectId } as any : undefined);
  const { createAnalysis } = useLifeDataMutations();
  const simulate = useSimulate("life-data");
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    projectId: filterProjectId || 1,
    name: "",
    distributionType: "weibull" as any,
    estimationMethod: "mle" as any,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createAnalysis({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: projectId || 1, name: "", distributionType: "weibull", estimationMethod: "mle" });
    if ((result as any)?.id) navigate(`/life-data/${(result as any).id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        {projectId && (
          <Link href={`/projects/${projectId}`}>
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/8 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium cursor-pointer hover:bg-blue-500/15 transition-colors w-fit">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to project
            </div>
          </Link>
        )}
        <VVBanner activeHref="/life-data" />
        <PageHeader
          title="Life Data Analysis"
          subtitle={projectId ? "Showing analyses for this project" : "Weibull++ / Distribution Fitting"}
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending} className="text-muted-foreground">
                <FlaskConical className="w-4 h-4 mr-1.5" />
                {simulate.isPending ? "Loading…" : "Simulate Data"}
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                    <Plus className="w-4 h-4 mr-2" /> New Analysis
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Analysis</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Analysis Name</label>
                    <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Bearing Lifetime Study" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Distribution</label>
                    <Select value={formData.distributionType} onValueChange={(v: any) => setFormData({ ...formData, distributionType: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weibull">Weibull</SelectItem>
                        <SelectItem value="exponential">Exponential</SelectItem>
                        <SelectItem value="lognormal">Lognormal</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Estimation Method</label>
                    <Select value={formData.estimationMethod} onValueChange={(v: any) => setFormData({ ...formData, estimationMethod: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mle">MLE</SelectItem>
                        <SelectItem value="rank_regression">Rank Regression</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full mt-2">Create Analysis</Button>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          }
        />

        <div className="flex items-center gap-2 flex-wrap">
          <ProjectFilter value={filterProjectId} onChange={id => { setFilterProjectId(id); setFormData(f => ({ ...f, projectId: id || 1 })); }} />
          {filterProjectId && (
            <button onClick={() => setFilterProjectId(undefined)} className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded border border-border/40 hover:border-border">
              Clear filter
            </button>
          )}
        </div>

        <DataTable
          columns={COLUMNS}
          data={analyses ?? []}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search by name or distribution..."
          searchFn={(r, q) =>
            r.name.toLowerCase().includes(q.toLowerCase()) ||
            r.distributionType.toLowerCase().includes(q.toLowerCase())
          }
          onRowClick={r => navigate(`/life-data/${r.id}`)}
          emptyMessage="No analyses yet. Create your first life data analysis."
        />
      </div>
    </Layout>
  );
}
