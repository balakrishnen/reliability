import { useState } from "react";
import { useLocation } from "wouter";
import { useListProjects } from "@workspace/api-client-react";
import { useProjectMutations } from "@/hooks/use-projects";
import { Layout } from "@/components/layout";
import { DataTable, ColDef } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FolderPlus, Trash2, BarChart3 } from "lucide-react";
import { format } from "date-fns";

type Project = NonNullable<ReturnType<typeof useListProjects>["data"]>[number];

function projectColumns(onDelete: (id: number) => void): ColDef<Project>[] {
  return [
    {
      key: "name",
      header: "Project Name",
      sortValue: r => r.name,
      cell: r => (
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 text-primary/60 shrink-0" />
          <div className="min-w-0">
            <span className="font-medium group-hover:text-primary transition-colors block truncate">{r.name}</span>
            {r.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{r.description}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: r => r.status ?? "",
      cell: r => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 capitalize whitespace-nowrap">
          {r.status}
        </span>
      ),
    },
    {
      key: "items",
      header: "Items",
      hideOnMobile: true,
      cell: r => (
        <div className="flex gap-3 text-xs text-muted-foreground font-mono">
          <span title="Life Data Analyses">A: {r.analysesCount ?? 0}</span>
          <span title="RBDs">R: {r.rbdCount ?? 0}</span>
          <span title="FMEAs">F: {r.fmeaCount ?? 0}</span>
          <span title="FRACAS">FR: {r.fracasCount ?? 0}</span>
        </div>
      ),
    },
    {
      key: "updatedAt",
      header: "Updated",
      sortValue: r => r.updatedAt,
      hideOnMobile: true,
      cell: r => <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">{format(new Date(r.updatedAt), "yyyy-MM-dd")}</span>,
    },
  ];
}

export default function Projects() {
  const { data: projects, isLoading } = useListProjects();
  const { createProject, deleteProject } = useProjectMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    createProject({ data: formData }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setFormData({ name: "", description: "" });
      },
    });
  };

  const columns = projectColumns((id) => {
    if (confirm("Delete project and all its data?")) deleteProject({ id });
  });

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <PageHeader
          title="Projects"
          subtitle="Manage reliability engineering projects"
          action={
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                  <FolderPlus className="w-4 h-4 mr-2" /> New Project
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create New Project</DialogTitle></DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Project Name *</label>
                    <Input
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Avionics Subsystem V2"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Optional description"
                    />
                  </div>
                  <Button type="submit" className="w-full mt-2">Create Project</Button>
                </form>
              </DialogContent>
            </Dialog>
          }
        />

        <DataTable
          columns={columns}
          data={projects ?? []}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchPlaceholder="Search projects..."
          searchFn={(r, q) =>
            r.name.toLowerCase().includes(q.toLowerCase()) ||
            (r.description ?? "").toLowerCase().includes(q.toLowerCase())
          }
          onRowClick={r => navigate(`/projects/${r.id}`)}
          rowActions={r => (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={e => {
                e.stopPropagation();
                if (confirm("Delete project and all its data?")) deleteProject({ id: r.id });
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
          emptyMessage="No projects yet. Create your first reliability project."
        />
      </div>
    </Layout>
  );
}
