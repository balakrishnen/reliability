import { useState } from "react";
import { useLocation } from "wouter";
import { useListFmeaStudies } from "@workspace/api-client-react";
import { useFmeaMutations } from "@/hooks/use-fmea";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export default function FmeaList() {
  const { data: studies, isLoading } = useListFmeaStudies();
  const { createStudy } = useFmeaMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ projectId: 1, name: "", systemName: "", revision: "A" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createStudy({ data: formData });
    setIsDialogOpen(false);
    setFormData({ ...formData, name: "", systemName: "" });
    if ((result as any)?.id) navigate(`/fmea/${(result as any).id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">FMEA Studies</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">Failure Mode and Effects Analysis</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4 mr-2" /> New Study
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader><DialogTitle>Create FMEA Study</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm">Study Name</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm">System Name</label>
                  <Input value={formData.systemName} onChange={e => setFormData({...formData, systemName: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Revision</label>
                  <Input value={formData.revision} onChange={e => setFormData({...formData, revision: e.target.value})} />
                </div>
                <Button type="submit" className="w-full">Create</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-border/50 shadow-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead>Study Name</TableHead>
                <TableHead>System</TableHead>
                <TableHead>Rev</TableHead>
                <TableHead>Failure Modes</TableHead>
                <TableHead>High RPNs</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : studies?.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No studies found.</TableCell></TableRow>
              ) : (
                studies?.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-secondary/20 cursor-pointer group"
                    onClick={() => navigate(`/fmea/${item.id}`)}
                  >
                    <TableCell className="font-medium text-foreground group-hover:text-primary transition-colors">{item.name}</TableCell>
                    <TableCell className="text-muted-foreground">{item.systemName}</TableCell>
                    <TableCell className="font-mono text-xs">{item.revision}</TableCell>
                    <TableCell className="font-mono text-xs">{item.failureModeCount}</TableCell>
                    <TableCell>
                      {item.highRpnCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20 text-xs font-mono font-medium">{item.highRpnCount} Critical</span>
                      ) : (
                        <span className="text-muted-foreground font-mono text-xs">0</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{format(new Date(item.updatedAt), "yyyy-MM-dd")}</TableCell>
                    <TableCell>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary/60 transition-colors ml-auto" />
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
