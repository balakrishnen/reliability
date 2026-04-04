import { useState } from "react";
import { useLocation, useSearch, Link } from "wouter";
import { useListFmeaStudies } from "@workspace/api-client-react";
import { useFmeaMutations } from "@/hooks/use-fmea";
import { Layout } from "@/components/layout";
import { DataTable, ColDef } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, FlaskConical, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { useSimulate } from "@/hooks/use-simulate";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import { ProjectFilter } from "@/components/project-filter";

type Study = NonNullable<ReturnType<typeof useListFmeaStudies>["data"]>[number];

const COLUMNS: ColDef<Study>[] = [
  {
    key: "name",
    header: "Study Name",
    sortValue: r => r.name,
    cell: r => <span className="font-medium group-hover:text-primary transition-colors">{r.name}</span>,
  },
  {
    key: "systemName",
    header: "System",
    sortValue: r => r.systemName ?? "",
    hideOnMobile: true,
    cell: r => <span className="text-sm text-muted-foreground">{r.systemName}</span>,
  },
  {
    key: "revision",
    header: "Rev",
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs font-bold">{r.revision}</span>,
  },
  {
    key: "failureModeCount",
    header: "Failure Modes",
    sortValue: r => r.failureModeCount ?? 0,
    hideOnMobile: true,
    cell: r => <span className="font-mono text-xs">{r.failureModeCount ?? 0}</span>,
  },
  {
    key: "highRpnCount",
    header: "High RPNs",
    sortValue: r => r.highRpnCount ?? 0,
    cell: r =>
      (r.highRpnCount ?? 0) > 0 ? (
        <span className="px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20 text-xs font-mono font-medium whitespace-nowrap">
          {r.highRpnCount} Critical
        </span>
      ) : (
        <span className="text-muted-foreground font-mono text-xs">0</span>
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

export default function FmeaList() {
  const search = useSearch();
  const projectId = Number(new URLSearchParams(search).get("projectId")) || undefined;
  const [filterProjectId, setFilterProjectId] = useState<number | undefined>(projectId);

  const { data: studies, isLoading } = useListFmeaStudies(filterProjectId ? { projectId: filterProjectId } as any : undefined);
  const { createStudy } = useFmeaMutations();
  const simulate = useSimulate("fmea");
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ projectId: filterProjectId || 1, name: "", systemName: "", revision: "A" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createStudy({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: projectId || 1, name: "", systemName: "", revision: "A" });
    if ((result as any)?.id) navigate(`/fmea/${(result as any).id}`);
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
        <DfrDdBanner activeHref="/fmea" />
        <PageHeader
          title="FMEA Studies"
          subtitle={projectId ? "Showing studies for this project" : "Failure Mode and Effects Analysis"}
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending} className="text-muted-foreground">
                <FlaskConical className="w-4 h-4 mr-1.5" />
                {simulate.isPending ? "Loading…" : "Simulate Data"}
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 shadow-sm">
                    <Plus className="w-4 h-4 mr-2" /> New Study
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create FMEA Study</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Study Name</label>
                    <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Landing Gear FMEA" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">System Name</label>
                    <Input value={formData.systemName} onChange={e => setFormData({ ...formData, systemName: e.target.value })} placeholder="e.g. Cessna 172S Skyhawk" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Revision</label>
                    <Input value={formData.revision} onChange={e => setFormData({ ...formData, revision: e.target.value })} placeholder="A" />
                  </div>
                  <Button type="submit" className="w-full mt-2">Create Study</Button>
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
          data={studies ?? []}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search by name or system..."
          searchFn={(r, q) =>
            r.name.toLowerCase().includes(q.toLowerCase()) ||
            (r.systemName ?? "").toLowerCase().includes(q.toLowerCase())
          }
          onRowClick={r => navigate(`/fmea/${r.id}`)}
          emptyMessage="No FMEA studies yet. Create your first study."
        />
      </div>
    </Layout>
  );
}
