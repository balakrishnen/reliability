import { useState } from "react";
import { useLocation } from "wouter";
import { useListLifeDataAnalyses } from "@workspace/api-client-react";
import { useLifeDataMutations } from "@/hooks/use-life-data";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export default function LifeData() {
  const { data: analyses, isLoading } = useListLifeDataAnalyses();
  const { createAnalysis, isCreating } = useLifeDataMutations();
  const [, navigate] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    projectId: 1,
    name: "",
    distributionType: "weibull" as any,
    estimationMethod: "mle" as any
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    const result = await createAnalysis({ data: formData });
    setIsDialogOpen(false);
    setFormData({ ...formData, name: "" });
    if ((result as any)?.id) navigate(`/life-data/${(result as any).id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Life Data Analysis</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">Weibull++ / Distribution Fitting</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25">
                <Plus className="w-4 h-4 mr-2" /> New Analysis
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader><DialogTitle>Create Analysis</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm text-foreground">Analysis Name</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-foreground">Distribution</label>
                  <Select value={formData.distributionType} onValueChange={(v:any) => setFormData({...formData, distributionType: v})}>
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
                  <label className="text-sm text-foreground">Estimation Method</label>
                  <Select value={formData.estimationMethod} onValueChange={(v:any) => setFormData({...formData, estimationMethod: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mle">Maximum Likelihood (MLE)</SelectItem>
                      <SelectItem value="rrank">Rank Regression (X)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={isCreating} className="w-full">Create</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border-border/50 shadow-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Distribution</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Points</TableHead>
                <TableHead>MTTF</TableHead>
                <TableHead className="w-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : analyses?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No analyses found.</TableCell></TableRow>
              ) : (
                analyses?.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-secondary/20 cursor-pointer group"
                    onClick={() => navigate(`/life-data/${item.id}`)}
                  >
                    <TableCell className="font-medium text-foreground group-hover:text-primary transition-colors">{item.name}</TableCell>
                    <TableCell className="capitalize font-mono text-xs">{item.distributionType}</TableCell>
                    <TableCell className="uppercase font-mono text-xs">{item.estimationMethod}</TableCell>
                    <TableCell className="font-mono text-xs">{item.dataPointsCount}</TableCell>
                    <TableCell className="font-mono text-xs">{item.mttf ? item.mttf.toFixed(2) : '--'}</TableCell>
                    <TableCell className="text-right">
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
