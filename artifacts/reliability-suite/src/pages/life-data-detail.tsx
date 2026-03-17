import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useGetLifeDataAnalysis } from "@workspace/api-client-react";
import { useLifeDataMutations } from "@/hooks/use-life-data";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ScatterChart, Scatter } from "recharts";
import { Calculator, Save, Plus, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function LifeDataDetail() {
  const [, params] = useRoute("/life-data/:id");
  const id = Number(params?.id);
  const { data: analysis, isLoading } = useGetLifeDataAnalysis(id, { query: { enabled: !!id } });
  const { updateAnalysis, computeAnalysis, isUpdating, isComputing } = useLifeDataMutations();
  
  const [points, setPoints] = useState<{id?: number, time: number, suspended: boolean, quantity: number}[]>([]);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (analysis?.dataPoints) {
      setPoints(analysis.dataPoints);
    }
  }, [analysis]);

  const handleAddPoint = () => setPoints([...points, { time: 0, suspended: false, quantity: 1 }]);
  const handleRemovePoint = (index: number) => setPoints(points.filter((_, i) => i !== index));
  
  const handleUpdatePoint = (index: number, field: string, value: any) => {
    const newPoints = [...points];
    newPoints[index] = { ...newPoints[index], [field]: value };
    setPoints(newPoints);
  };

  const handleSave = async () => {
    if (!analysis) return;
    await updateAnalysis({ id, data: { dataPoints: points as any } });
  };

  const handleCompute = async () => {
    await handleSave();
    const res = await computeAnalysis({ id });
    setResults(res);
  };

  if (isLoading || !analysis) return <Layout><div className="p-8 font-mono text-muted-foreground">Loading analysis...</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6 animate-in fade-in duration-500 pb-20">
        <div className="flex items-center gap-4">
          <Link href="/life-data" className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{analysis.name}</h1>
            <p className="text-muted-foreground font-mono text-sm capitalize">
              {analysis.distributionType} • {analysis.estimationMethod}
            </p>
          </div>
          <div className="ml-auto flex gap-3">
            <Button variant="outline" onClick={handleSave} disabled={isUpdating} className="border-border/50">
              <Save className="w-4 h-4 mr-2" /> {isUpdating ? "Saving..." : "Save Data"}
            </Button>
            <Button onClick={handleCompute} disabled={isComputing} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Calculator className="w-4 h-4 mr-2" /> {isComputing ? "Computing..." : "Compute"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <Card className="border-border/50 shadow-md flex flex-col h-[500px]">
              <div className="p-4 border-b border-border/50 flex justify-between items-center bg-secondary/20">
                <h3 className="font-semibold text-sm">Data Sheet</h3>
                <Button variant="ghost" size="sm" onClick={handleAddPoint} className="h-8 px-2 text-xs">
                  <Plus className="w-3 h-3 mr-1" /> Add Row
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-0">
                <table className="w-full text-sm font-mono text-left">
                  <thead className="bg-secondary/10 sticky top-0 z-10 backdrop-blur-sm">
                    <tr>
                      <th className="p-3 font-medium text-muted-foreground">Time-to-Failure</th>
                      <th className="p-3 font-medium text-muted-foreground text-center">Suspended</th>
                      <th className="p-3 font-medium text-muted-foreground">Qty</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((pt, i) => (
                      <tr key={i} className="border-b border-border/20 hover:bg-secondary/10">
                        <td className="p-2">
                          <Input type="number" value={pt.time || ''} onChange={e => handleUpdatePoint(i, 'time', parseFloat(e.target.value))} className="h-8 bg-transparent border-border/50 font-mono" />
                        </td>
                        <td className="p-2 text-center">
                          <Checkbox checked={pt.suspended} onCheckedChange={c => handleUpdatePoint(i, 'suspended', !!c)} />
                        </td>
                        <td className="p-2">
                          <Input type="number" value={pt.quantity || ''} onChange={e => handleUpdatePoint(i, 'quantity', parseInt(e.target.value))} className="h-8 w-16 bg-transparent border-border/50 font-mono" />
                        </td>
                        <td className="p-2 text-right">
                          <button onClick={() => handleRemovePoint(i)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {(results || analysis.mttf) && (
              <Card className="p-5 border-border/50 shadow-md bg-secondary/10">
                <h3 className="font-semibold text-sm mb-4">Parameters & Results</h3>
                <div className="grid grid-cols-2 gap-4 font-mono text-sm">
                  {(results?.beta || analysis.beta) && (
                    <div><span className="text-muted-foreground block text-xs">Beta (β)</span>{(results?.beta || analysis.beta)?.toFixed(4)}</div>
                  )}
                  {(results?.eta || analysis.eta) && (
                    <div><span className="text-muted-foreground block text-xs">Eta (η)</span>{(results?.eta || analysis.eta)?.toFixed(4)}</div>
                  )}
                  <div><span className="text-muted-foreground block text-xs">MTTF</span>{(results?.mttf || analysis.mttf)?.toFixed(2)}</div>
                  <div><span className="text-muted-foreground block text-xs">Data Points</span>{points.length}</div>
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 border-border/50 shadow-md h-[400px] flex flex-col">
              <h3 className="font-semibold text-sm mb-6">Reliability vs Time</h3>
              <div className="flex-1 w-full relative">
                {!results?.reliabilityCurve ? (
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-lg">Compute to generate chart</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results.reliabilityCurve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} />
                      <YAxis domain={[0, 1]} stroke="hsl(var(--muted-foreground))" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} />
                      <RechartsTooltip contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontFamily: 'JetBrains Mono', fontSize: '12px'}} />
                      <Line type="monotone" dataKey="reliability" stroke="hsl(var(--primary))" strokeWidth={3} dot={false} activeDot={{r: 6, fill: "hsl(var(--primary))", stroke: "hsl(var(--background))", strokeWidth: 2}} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>

            <Card className="p-6 border-border/50 shadow-md h-[400px] flex flex-col">
              <h3 className="font-semibold text-sm mb-6">Probability Plot</h3>
              <div className="flex-1 w-full relative">
                 {!results?.probabilityPlotPoints ? (
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground font-mono text-sm border border-dashed border-border/50 rounded-lg">Compute to generate plot</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="time" type="number" stroke="hsl(var(--muted-foreground))" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} scale="log" domain={['auto', 'auto']} />
                      <YAxis dataKey="unreliability" type="number" stroke="hsl(var(--muted-foreground))" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} />
                      <RechartsTooltip cursor={{strokeDasharray: '3 3'}} contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontFamily: 'JetBrains Mono', fontSize: '12px'}} />
                      <Scatter name="Points" data={results.probabilityPlotPoints} fill="hsl(var(--chart-2))" />
                    </ScatterChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
