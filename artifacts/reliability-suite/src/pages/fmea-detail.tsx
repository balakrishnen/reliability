import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useGetFmeaStudy } from "@workspace/api-client-react";
import { useFmeaMutations } from "@/hooks/use-fmea";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Plus, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

function getRpnColor(rpn: number) {
  if (rpn >= 200) return "bg-red-500/20 text-red-400 border-red-500/30";
  if (rpn >= 100) return "bg-orange-500/20 text-orange-400 border-orange-500/30";
  return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
}

export default function FmeaDetail() {
  const [, params] = useRoute("/fmea/:id");
  const id = Number(params?.id);
  const { data: study, isLoading } = useGetFmeaStudy(id, { query: { enabled: !!id } });
  const { addMode, updateMode } = useFmeaMutations();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [modeForm, setModeForm] = useState<any>({ severity: 1, occurrence: 1, detection: 1 });
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleAdd = async () => {
    await addMode({ id, data: modeForm });
    setIsAddOpen(false);
    setModeForm({ severity: 1, occurrence: 1, detection: 1 });
  };

  const handleUpdate = async () => {
    if(!editingId) return;
    await updateMode({ modeId: editingId, data: modeForm });
    setEditingId(null);
  };

  const openEdit = (mode: any) => {
    setModeForm(mode);
    setEditingId(mode.id);
  };

  if (isLoading || !study) return <Layout><div className="p-8 font-mono text-muted-foreground">Loading FMEA Worksheet...</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in pb-20">
        <div className="flex items-center justify-between border-b border-border/40 pb-6">
          <div className="flex items-center gap-4">
            <Link href="/fmea" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground"><ArrowLeft className="w-5 h-5" /></Link>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{study.name}</h1>
              <p className="text-muted-foreground font-mono text-sm">System: {study.systemName} • Rev {study.revision}</p>
            </div>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground"><Plus className="w-4 h-4 mr-2"/> Add Row</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl bg-card border-border">
              <DialogHeader><DialogTitle>Add Failure Mode</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2"><label className="text-xs">Component</label><Input value={modeForm.component||''} onChange={e=>setModeForm({...modeForm, component: e.target.value})}/></div>
                <div className="space-y-2"><label className="text-xs">Function</label><Input value={modeForm.function||''} onChange={e=>setModeForm({...modeForm, function: e.target.value})}/></div>
                <div className="col-span-2 space-y-2"><label className="text-xs">Failure Mode</label><Input value={modeForm.failureMode||''} onChange={e=>setModeForm({...modeForm, failureMode: e.target.value})}/></div>
                <div className="space-y-2"><label className="text-xs">Effects</label><Textarea value={modeForm.failureEffect||''} onChange={e=>setModeForm({...modeForm, failureEffect: e.target.value})}/></div>
                <div className="space-y-2"><label className="text-xs">Causes</label><Textarea value={modeForm.failureCause||''} onChange={e=>setModeForm({...modeForm, failureCause: e.target.value})}/></div>
                <div className="col-span-2 flex gap-4 p-4 bg-secondary/20 rounded-lg border border-border/50">
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Severity (1-10)</label><Input type="number" min={1} max={10} value={modeForm.severity} onChange={e=>setModeForm({...modeForm, severity: parseInt(e.target.value)})} className="font-mono bg-background"/></div>
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Occurrence (1-10)</label><Input type="number" min={1} max={10} value={modeForm.occurrence} onChange={e=>setModeForm({...modeForm, occurrence: parseInt(e.target.value)})} className="font-mono bg-background"/></div>
                  <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Detection (1-10)</label><Input type="number" min={1} max={10} value={modeForm.detection} onChange={e=>setModeForm({...modeForm, detection: parseInt(e.target.value)})} className="font-mono bg-background"/></div>
                  <div className="flex-1 flex flex-col justify-end">
                    <div className="text-center p-2 bg-background border border-border rounded font-mono font-bold text-lg">
                      { (modeForm.severity||1) * (modeForm.occurrence||1) * (modeForm.detection||1) }
                    </div>
                  </div>
                </div>
              </div>
              <Button onClick={handleAdd} className="w-full mt-4">Save Row</Button>
            </DialogContent>
          </Dialog>
        </div>

        {/* Dense Spreadsheet View */}
        <div className="bg-card border border-border/50 shadow-xl overflow-x-auto rounded-none sm:rounded-xl">
          <table className="w-full text-xs text-left min-w-[1200px]">
            <thead className="bg-secondary/40 font-mono text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/50">
              <tr>
                <th className="p-3 w-48 border-r border-border/30">Item / Function</th>
                <th className="p-3 w-48 border-r border-border/30">Failure Mode & Causes</th>
                <th className="p-3 w-48 border-r border-border/30">Effects</th>
                <th className="p-3 w-10 text-center border-r border-border/30">S</th>
                <th className="p-3 w-10 text-center border-r border-border/30">O</th>
                <th className="p-3 w-10 text-center border-r border-border/30">D</th>
                <th className="p-3 w-16 text-center border-r border-border/30 font-bold">RPN</th>
                <th className="p-3 border-r border-border/30">Recommended Actions</th>
                <th className="p-3 w-16 text-center border-r border-border/30">Rev RPN</th>
                <th className="p-3 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {study.failureModes?.map((mode) => (
                <tr key={mode.id} className="hover:bg-secondary/10 transition-colors group">
                  <td className="p-3 border-r border-border/30 align-top">
                    <div className="font-medium text-foreground mb-1">{mode.component}</div>
                    <div className="text-muted-foreground">{mode.function}</div>
                  </td>
                  <td className="p-3 border-r border-border/30 align-top">
                    <div className="font-medium text-destructive mb-1">{mode.failureMode}</div>
                    <div className="text-muted-foreground">Cause: {mode.failureCause}</div>
                  </td>
                  <td className="p-3 border-r border-border/30 align-top text-muted-foreground">{mode.failureEffect}</td>
                  <td className="p-3 text-center border-r border-border/30 font-mono align-top">{mode.severity}</td>
                  <td className="p-3 text-center border-r border-border/30 font-mono align-top">{mode.occurrence}</td>
                  <td className="p-3 text-center border-r border-border/30 font-mono align-top">{mode.detection}</td>
                  <td className="p-3 text-center border-r border-border/30 align-top">
                    <div className={cn("px-2 py-1 rounded border font-mono font-bold text-xs inline-block", getRpnColor(mode.rpn))}>
                      {mode.rpn}
                    </div>
                  </td>
                  <td className="p-3 border-r border-border/30 align-top text-muted-foreground">
                    {mode.recommendedActions || <span className="opacity-30 italic">No actions defined</span>}
                    {mode.responsibility && <div className="mt-2 text-[10px] uppercase font-mono bg-secondary/30 inline-block px-1 rounded">Owner: {mode.responsibility}</div>}
                  </td>
                  <td className="p-3 text-center border-r border-border/30 align-top">
                    {mode.revisedRpn ? (
                      <div className={cn("px-2 py-1 rounded border font-mono font-bold text-xs inline-block", getRpnColor(mode.revisedRpn))}>{mode.revisedRpn}</div>
                    ) : '--'}
                  </td>
                  <td className="p-2 text-center align-top">
                    <Dialog open={editingId === mode.id} onOpenChange={(o) => !o && setEditingId(null)}>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(mode)}>
                          <Settings2 className="w-3 h-3 text-muted-foreground hover:text-primary" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl bg-card border-border">
                        <DialogHeader><DialogTitle>Edit Failure Mode</DialogTitle></DialogHeader>
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          <div className="space-y-2"><label className="text-xs">Component</label><Input value={modeForm.component||''} onChange={e=>setModeForm({...modeForm, component: e.target.value})}/></div>
                          <div className="space-y-2"><label className="text-xs">Function</label><Input value={modeForm.function||''} onChange={e=>setModeForm({...modeForm, function: e.target.value})}/></div>
                          <div className="space-y-2 col-span-2"><label className="text-xs">Actions Taken</label><Textarea value={modeForm.actionTaken||''} onChange={e=>setModeForm({...modeForm, actionTaken: e.target.value})}/></div>
                          <div className="col-span-2 flex gap-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                            <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Severity</label><Input type="number" value={modeForm.revisedSeverity||''} onChange={e=>setModeForm({...modeForm, revisedSeverity: parseInt(e.target.value)})} className="bg-background"/></div>
                            <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Occurrence</label><Input type="number" value={modeForm.revisedOccurrence||''} onChange={e=>setModeForm({...modeForm, revisedOccurrence: parseInt(e.target.value)})} className="bg-background"/></div>
                            <div className="flex-1 space-y-2"><label className="text-xs font-mono text-muted-foreground">Rev Detection</label><Input type="number" value={modeForm.revisedDetection||''} onChange={e=>setModeForm({...modeForm, revisedDetection: parseInt(e.target.value)})} className="bg-background"/></div>
                          </div>
                        </div>
                        <Button onClick={handleUpdate} className="w-full mt-4">Update Row</Button>
                      </DialogContent>
                    </Dialog>
                  </td>
                </tr>
              ))}
              {(!study.failureModes || study.failureModes.length === 0) && (
                <tr><td colSpan={10} className="p-8 text-center text-muted-foreground font-mono">No failure modes added to this study yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
