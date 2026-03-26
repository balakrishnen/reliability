import { useState } from "react";
import { useLocation } from "wouter";
import { useListSnAnalyses, useSnMutations } from "@/hooks/use-sn-analysis";
import { Layout } from "@/components/layout";
import { DataTable, ColDef } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, FlaskConical } from "lucide-react";
import { DfrDdBanner } from "@/components/dfr-dd-banner";
import type { SnAnalysis } from "@/hooks/use-sn-analysis";
import { useSimulate } from "@/hooks/use-simulate";

const COLUMNS: ColDef<SnAnalysis>[] = [
  {
    key: "name",
    header: "Analysis Name",
    sortValue: r => r.name,
    cell: r => (
      <span className="font-medium group-hover:text-primary transition-colors">{r.name}</span>
    ),
  },
  {
    key: "material",
    header: "Material",
    sortValue: r => r.material ?? "",
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs text-muted-foreground">{r.material ?? "—"}</span>
    ),
  },
  {
    key: "k",
    header: "Slope k",
    sortValue: r => r.k ?? 0,
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs text-primary font-semibold">
        {r.k != null ? r.k.toFixed(3) : "—"}
      </span>
    ),
  },
  {
    key: "nd",
    header: "N_D (cycles)",
    sortValue: r => r.nd ?? 0,
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs">
        {r.nd != null ? r.nd.toExponential(2) : "—"}
      </span>
    ),
  },
  {
    key: "sd",
    header: "S_D (MPa)",
    sortValue: r => r.sd ?? 0,
    cell: r => (
      <span className={`font-mono text-xs font-semibold ${r.sd != null ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
        {r.sd != null ? r.sd.toFixed(1) : "—"}
      </span>
    ),
  },
  {
    key: "dataPointsCount",
    header: "Data Points",
    sortValue: r => r.dataPointsCount ?? 0,
    hideOnMobile: true,
    cell: r => (
      <span className="font-mono text-xs">{r.dataPointsCount ?? 0}</span>
    ),
  },
];

export default function SnAnalysisList() {
  const { data: analyses, isLoading } = useListSnAnalyses();
  const { createAnalysis, isCreating } = useSnMutations();
  const simulate = useSimulate("sn-analysis");
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", material: "", description: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createAnalysis({
      name: formData.name,
      material: formData.material || undefined,
      description: formData.description || undefined,
    });
    setIsDialogOpen(false);
    setFormData({ name: "", material: "", description: "" });
    if (result?.id) navigate(`/sn-analysis/${result.id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <DfrDdBanner activeHref="/sn-analysis" />
        <PageHeader
          title="S-N Curve Analysis"
          subtitle="Wöhler fatigue curve fitting powered by pylife"
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending} className="text-muted-foreground">
                <FlaskConical className="w-4 h-4 mr-1.5" />
                {simulate.isPending ? "Loading…" : "Simulate Data"}
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 shadow-sm">
                    <Plus className="w-4 h-4 mr-2" /> New Analysis
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create S-N Analysis</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Analysis Name *</Label>
                    <Input
                      id="name"
                      placeholder="e.g. Steel SAE 4340 – R=–1"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="material">Material</Label>
                    <Input
                      id="material"
                      placeholder="e.g. SAE 4340, Al 2024-T3"
                      value={formData.material}
                      onChange={e => setFormData({ ...formData, material: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="desc">Description</Label>
                    <Input
                      id="desc"
                      placeholder="Optional notes"
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={!formData.name || isCreating}>
                      {isCreating ? "Creating…" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          }
        />

        <DataTable
          columns={COLUMNS}
          data={analyses ?? []}
          rowKey={r => r.id}
          isLoading={isLoading}
          searchFn={(r, q) =>
            r.name.toLowerCase().includes(q) || (r.material ?? "").toLowerCase().includes(q)
          }
          onRowClick={r => navigate(`/sn-analysis/${r.id}`)}
          emptyMessage="No S-N analyses yet. Create one to start fitting Wöhler curves."
        />
      </div>
    </Layout>
  );
}
