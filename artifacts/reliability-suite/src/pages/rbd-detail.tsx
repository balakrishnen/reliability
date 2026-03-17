import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useGetRbdDiagram } from "@workspace/api-client-react";
import { useRbdMutations } from "@/hooks/use-rbd";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Save, Plus, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function RbdDetail() {
  const [, params] = useRoute("/rbd/:id");
  const id = Number(params?.id);
  const { data: diagram, isLoading } = useGetRbdDiagram(id, { query: { enabled: !!id } });
  const { updateRbd, computeRbd, isComputing } = useRbdMutations();
  
  const [blocks, setBlocks] = useState<any[]>([]);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (diagram?.blocks) setBlocks(diagram.blocks);
  }, [diagram]);

  const handleAddBlock = () => setBlocks([...blocks, { name: "New Block", blockType: "component", reliability: 0.99, positionX: 0, positionY: 0, redundancyType: "none" }]);
  const handleUpdateBlock = (index: number, field: string, value: any) => {
    const newB = [...blocks];
    newB[index] = { ...newB[index], [field]: value };
    setBlocks(newB);
  };

  const handleSave = async () => {
    if (!diagram) return;
    await updateRbd({ id, data: { blocks: blocks as any, connections: diagram.connections as any } });
  };

  const handleCompute = async () => {
    await handleSave();
    const res = await computeRbd({ id });
    setResults(res);
  };

  if (isLoading || !diagram) return <Layout><div className="p-8 font-mono text-muted-foreground">Loading RBD...</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in pb-20">
        <div className="flex items-center gap-4">
          <Link href="/rbd" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors"><ArrowLeft className="w-5 h-5" /></Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{diagram.name}</h1>
            <p className="text-muted-foreground font-mono text-sm">{diagram.description || "System configuration"}</p>
          </div>
          <div className="ml-auto flex gap-3">
            <Button variant="outline" onClick={handleSave} className="border-border/50"><Save className="w-4 h-4 mr-2" /> Save</Button>
            <Button onClick={handleCompute} disabled={isComputing} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"><Calculator className="w-4 h-4 mr-2" /> Compute</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border-border/50 shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-semibold text-sm">System Blocks</h3>
              <Button size="sm" onClick={handleAddBlock}><Plus className="w-3 h-3 mr-1" /> Add Block</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-mono text-left">
                <thead className="bg-secondary/20">
                  <tr>
                    <th className="p-3 font-medium">Name</th>
                    <th className="p-3 font-medium">Type</th>
                    <th className="p-3 font-medium">Reliability (R)</th>
                    <th className="p-3 font-medium">Redundancy</th>
                  </tr>
                </thead>
                <tbody>
                  {blocks.map((b, i) => (
                    <tr key={i} className="border-b border-border/20">
                      <td className="p-2"><Input value={b.name} onChange={e => handleUpdateBlock(i, 'name', e.target.value)} className="h-8 bg-transparent" /></td>
                      <td className="p-2 w-32">
                        <Select value={b.blockType} onValueChange={v => handleUpdateBlock(i, 'blockType', v)}>
                          <SelectTrigger className="h-8 bg-transparent"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="component">Component</SelectItem><SelectItem value="source">Source</SelectItem><SelectItem value="sink">Sink</SelectItem></SelectContent>
                        </Select>
                      </td>
                      <td className="p-2 w-32"><Input type="number" step="0.001" value={b.reliability} onChange={e => handleUpdateBlock(i, 'reliability', parseFloat(e.target.value))} className="h-8 bg-transparent" /></td>
                      <td className="p-2 w-32">
                        <Select value={b.redundancyType} onValueChange={v => handleUpdateBlock(i, 'redundancyType', v)}>
                          <SelectTrigger className="h-8 bg-transparent"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="none">None</SelectItem><SelectItem value="parallel">Parallel</SelectItem><SelectItem value="kofn">k-of-n</SelectItem></SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="border-border/50 shadow-md p-6 bg-secondary/10 flex flex-col">
            <h3 className="font-semibold text-sm mb-4">System Results</h3>
            {results || diagram.systemReliability ? (
              <div className="space-y-6">
                <div className="p-4 bg-primary/10 rounded-xl border border-primary/20 text-center">
                  <div className="text-xs text-primary font-mono uppercase tracking-wider mb-1">System Reliability</div>
                  <div className="text-4xl font-bold tracking-tight text-foreground">
                    {((results?.systemReliability || diagram.systemReliability) * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 font-mono text-sm">
                  <div><span className="text-muted-foreground block text-xs">MTTF</span>{(results?.systemMttf || diagram.systemMttf)?.toFixed(2)}</div>
                  <div><span className="text-muted-foreground block text-xs">Failure Rate</span>{results?.systemFailureRate?.toExponential(2) || '--'}</div>
                </div>
                {results?.importanceRanking && (
                   <div className="mt-4">
                     <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2 font-mono">Importance Ranking</h4>
                     {results.importanceRanking.slice(0,3).map((rk:any, i:number) => (
                       <div key={i} className="flex justify-between items-center py-1 border-b border-border/20 last:border-0 font-mono text-sm">
                         <span>{rk.blockName}</span>
                         <span className="text-muted-foreground">{rk.birnbaumImportance.toFixed(4)}</span>
                       </div>
                     ))}
                   </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm font-mono border border-dashed border-border/50 rounded-lg">
                Run Compute to see results
              </div>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
