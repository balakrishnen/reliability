import { useState } from "react";
import { Link } from "wouter";
import { useListRbdDiagrams } from "@workspace/api-client-react";
import { useRbdMutations } from "@/hooks/use-rbd";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GitMerge, Plus, ArrowRight } from "lucide-react";

export default function RbdList() {
  const { data: diagrams, isLoading } = useListRbdDiagrams();
  const { createRbd, isComputing } = useRbdMutations();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ projectId: 1, name: "", description: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    await createRbd({ data: formData });
    setIsDialogOpen(false);
    setFormData({ ...formData, name: "", description: "" });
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
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : diagrams?.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No RBDs found.</TableCell></TableRow>
              ) : (
                diagrams?.map((item) => (
                  <TableRow key={item.id} className="hover:bg-secondary/20">
                    <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                    <TableCell className="font-mono text-xs">{item.blockCount}</TableCell>
                    <TableCell className="font-mono text-xs">{item.systemReliability ? (item.systemReliability * 100).toFixed(4) + '%' : '--'}</TableCell>
                    <TableCell className="font-mono text-xs">{item.systemMttf ? item.systemMttf.toFixed(2) : '--'}</TableCell>
                    <TableCell className="text-right">
                      <Link href={`/rbd/${item.id}`} className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                        Open <ArrowRight className="w-3 h-3 ml-1" />
                      </Link>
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
