import { useState } from "react";
import { useLocation } from "wouter";
import { useListRbdDiagrams } from "@workspace/api-client-react";
import { useRbdMutations } from "@/hooks/use-rbd";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, ChevronRight } from "lucide-react";

export default function RbdList() {
  const { data: diagrams, isLoading } = useListRbdDiagrams();
  const { createRbd } = useRbdMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ projectId: 1, name: "", description: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createRbd({ data: formData });
    setIsDialogOpen(false);
    setFormData({ ...formData, name: "", description: "" });
    if ((result as any)?.id) navigate(`/rbd/${(result as any).id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Reliability Block Diagrams</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">System configuration modeling</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4 mr-2" /> New Diagram
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader><DialogTitle>Create RBD</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm">Diagram Name</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Description</label>
                  <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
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
                <TableHead>Diagram Name</TableHead>
                <TableHead>Blocks</TableHead>
                <TableHead>System Reliability</TableHead>
                <TableHead>System MTTF</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : diagrams?.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No RBDs found.</TableCell></TableRow>
              ) : (
                diagrams?.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-secondary/20 cursor-pointer group"
                    onClick={() => navigate(`/rbd/${item.id}`)}
                  >
                    <TableCell className="font-medium text-foreground group-hover:text-primary transition-colors">{item.name}</TableCell>
                    <TableCell className="font-mono text-xs">{item.blockCount}</TableCell>
                    <TableCell className="font-mono text-xs">{item.systemReliability ? (item.systemReliability * 100).toFixed(4) + '%' : '--'}</TableCell>
                    <TableCell className="font-mono text-xs">{item.systemMttf ? item.systemMttf.toFixed(2) : '--'}</TableCell>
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
