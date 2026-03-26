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
import { Plus, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: "bg-red-500/10 text-red-400 border-red-500/20",
    investigating: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    corrective_action: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    closed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  };
  return <span className={cn("px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold border", styles[status])}>{status.replace('_', ' ')}</span>;
}

export default function FracasList() {
  const { data: reports, isLoading } = useListFracasReports();
  const { createReport } = useFracasMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState<any>({
    projectId: 1, title: "", description: "", failureDate: new Date().toISOString().split('T')[0], system: "", severity: "minor"
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await createReport({ data: formData });
    setIsDialogOpen(false);
    setFormData({ projectId: 1, title: "", description: "", failureDate: new Date().toISOString().split('T')[0], system: "", severity: "minor" });
    if ((result as any)?.id) navigate(`/fracas/${(result as any).id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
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
                  <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-xs">Description</label>
                  <Textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">System Affected</label>
                  <Input value={formData.system} onChange={e => setFormData({...formData, system: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">Date of Failure</label>
                  <Input type="date" value={formData.failureDate} onChange={e => setFormData({...formData, failureDate: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs">Severity</label>
                  <Select value={formData.severity} onValueChange={v => setFormData({...formData, severity: v})}>
                    <SelectTrigger><SelectValue/></SelectTrigger>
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

        <Card className="border-border/50 shadow-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead className="w-32">Report #</TableHead>
                <TableHead>Title & System</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : reports?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No reports found.</TableCell></TableRow>
              ) : (
                reports?.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-secondary/20 cursor-pointer group"
                    onClick={() => navigate(`/fracas/${item.id}`)}
                  >
                    <TableCell className="font-mono text-xs font-bold text-muted-foreground">{item.reportNumber}</TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground group-hover:text-primary transition-colors">{item.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{item.system}</div>
                    </TableCell>
                    <TableCell>
                      <span className={cn("text-xs font-mono font-medium", item.severity==='critical'?'text-red-400':item.severity==='major'?'text-orange-400':'text-blue-400')}>
                        {item.severity.toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell><StatusBadge status={item.status} /></TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{format(new Date(item.failureDate), "MMM d, yyyy")}</TableCell>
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
