import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useListRbdDiagrams } from "@workspace/api-client-react";
import { useRbdMutations } from "@/hooks/use-rbd";
import { Layout } from "@/components/layout";
import { DataTable, ColDef } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, FlaskConical, ArrowLeft } from "lucide-react";
import { useSimulate } from "@/hooks/use-simulate";
import { ProductPlanningBanner } from "@/components/dfr-dd-banner";
import { Link } from "wouter";
import { ProjectFilter } from "@/components/project-filter";

type Diagram = NonNullable<ReturnType<typeof useListRbdDiagrams>["data"]>[number];

const COLUMNS: ColDef<Diagram>[] = [
  {
    key: "name",
    header: "Diagram Name",
    sortValue: r => r.name,
    cell: r => <span className="font-medium group-hover:text-primary transition-colors">{r.name}</span>,
  },
  {
    key: "blockCount",
    header: "Blocks",
    sortValue: r => r.blockCount ?? 0,
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs">{r.blockCount ?? 0}</span>,
  },
  {
    key: "systemReliability",
    header: "System Reliability",
    sortValue: r => r.systemReliability ?? 0,
    cell: r => (
      <span className={`font-mono text-xs font-semibold ${r.systemReliability ? (r.systemReliability >= 0.99 ? "text-emerald-600 dark:text-emerald-400" : r.systemReliability >= 0.95 ? "text-blue-600 dark:text-blue-400" : "text-amber-600 dark:text-amber-400") : "text-muted-foreground"}`}>
        {r.systemReliability ? (r.systemReliability * 100).toFixed(4) + "%" : "--"}
      </span>
    ),
  },
  {
    key: "systemMttf",
    header: "System MTTF",
    sortValue: r => r.systemMttf ?? 0,
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs text-primary font-semibold">
        {r.systemMttf ? r.systemMttf.toFixed(2) : "--"}
      </span>
    ),
  },
];

export default function RbdList() {
  const search = useSearch();
  const projectId = Number(new URLSearchParams(search).get("projectId")) || undefined;
  const [filterProjectId, setFilterProjectId] = useState<number | undefined>(projectId);

  const { data: diagrams, isLoading } = useListRbdDiagrams(filterProjectId ? { projectId: filterProjectId } as any : undefined);
  const { createRbd } = useRbdMutations();
  const simulate = useSimulate("rbd");
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ projectId: filterProjectId || 1, name: "", description: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createRbd({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: projectId || 1, name: "", description: "" });
    if ((result as any)?.id) navigate(`/rbd/${(result as any).id}`);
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
        <ProductPlanningBanner activeHref="/rbd" />
        <PageHeader
          title="Reliability Block Diagrams"
          subtitle={projectId ? `Showing diagrams for this project` : "System configuration modeling"}
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending} className="text-muted-foreground">
                <FlaskConical className="w-4 h-4 mr-1.5" />
                {simulate.isPending ? "Loading…" : "Simulate Data"}
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 shadow-sm">
                    <Plus className="w-4 h-4 mr-2" /> New Diagram
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create RBD</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Diagram Name</label>
                    <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Cessna 172 System Model" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Optional description" />
                  </div>
                  <Button type="submit" className="w-full mt-2">Create Diagram</Button>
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
          data={diagrams ?? []}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search diagrams..."
          searchFn={(r, q) => r.name.toLowerCase().includes(q.toLowerCase())}
          onRowClick={r => navigate(`/rbd/${r.id}`)}
          emptyMessage="No diagrams yet. Create your first reliability block diagram."
        />
      </div>
    </Layout>
  );
}
