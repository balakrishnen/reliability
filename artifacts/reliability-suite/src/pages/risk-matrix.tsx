import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { LayoutGrid, Plus, Trash2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { ToolArtifactToolbar } from "@/components/save-tool-artifact";
import { VVBanner } from "@/components/dfr-dd-banner";
import { cn } from "@/lib/utils";

interface RiskItem {
  id: string;
  name: string;
  severity: number;
  likelihood: number;
  description: string;
  mitigation: string;
}

const SEV_LABELS = ["", "Negligible", "Minor", "Moderate", "Critical", "Catastrophic"];
const LIK_LABELS = ["", "Rare", "Unlikely", "Possible", "Likely", "Almost Certain"];

function rpn(s: number, l: number) { return s * l; }

function riskLevel(score: number): { label: string; color: string; bg: string; border: string } {
  if (score >= 15) return { label: "Critical", color: "text-red-700 dark:text-red-300", bg: "bg-red-500", border: "border-red-300 dark:border-red-700" };
  if (score >= 10) return { label: "High",     color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-400", border: "border-amber-300 dark:border-amber-700" };
  if (score >= 5)  return { label: "Medium",   color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-300", border: "border-amber-300 dark:border-amber-700" };
  return { label: "Low", color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-400", border: "border-emerald-300 dark:border-emerald-700" };
}

function cellColor(s: number, l: number): string {
  const score = rpn(s, l);
  if (score >= 15) return "bg-red-100 dark:bg-red-950/50 border-red-200 dark:border-red-900";
  if (score >= 10) return "bg-amber-100 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900";
  if (score >= 5)  return "bg-amber-100 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900";
  return "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900";
}

export default function RiskMatrix() {
  const { toast } = useToast();
  const [items, setItems] = useState<RiskItem[]>([
    { id: "1", name: "Power Supply Failure", severity: 4, likelihood: 2, description: "Main power supply unit fails unexpectedly", mitigation: "Redundant PSU, UPS backup" },
    { id: "2", name: "Firmware Bug", severity: 3, likelihood: 3, description: "Critical firmware defect causing incorrect output", mitigation: "Code review, unit testing" },
    { id: "3", name: "Thermal Overload", severity: 5, likelihood: 1, description: "Component temperatures exceed rated limits", mitigation: "Thermal management system" },
  ]);
  const [form, setForm] = useState<Omit<RiskItem, "id">>({ name: "", severity: 3, likelihood: 3, description: "", mitigation: "" });
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addItem = () => {
    if (!form.name.trim()) { toast({ title: "Name required", variant: "destructive" }); return; }
    setItems(prev => [...prev, { ...form, id: Date.now().toString() }]);
    setForm({ name: "", severity: 3, likelihood: 3, description: "", mitigation: "" });
    setShowForm(false);
  };

  const removeItem = (id: string) => setItems(prev => prev.filter(r => r.id !== id));

  const SEVERITIES = [5, 4, 3, 2, 1];
  const LIKELIHOODS = [1, 2, 3, 4, 5];

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <VVBanner activeHref="/risk-matrix" />
        <div className="flex justify-end">
          <ToolArtifactToolbar
            toolType="risk-matrix"
            toolLabel="Risk Matrix"
            getCurrentSnapshot={() => ({
              config: { items },
              results: null,
            })}
            onLoad={art => {
              const c = art.config as { items?: RiskItem[] };
              if (c.items) setItems(c.items);
            }}
          />
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <LayoutGrid className="w-6 h-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">Risk Matrix</h1>
              <Badge variant="outline" className="font-mono text-xs">CRE §II.B</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">Severity × Likelihood assessment — prioritize risks for mitigation</p>
          </div>
          <Button size="sm" onClick={() => setShowForm(f => !f)}>
            <Plus className="w-4 h-4 mr-1" /> Add Risk
          </Button>
        </div>

        {showForm && (
          <Card className="p-5 border-primary/20 bg-primary/5">
            <h3 className="font-semibold mb-4">New Risk Item</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Risk / Hazard Name</Label>
                <Input className="mt-1.5" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Battery thermal runaway" />
              </div>
              <div>
                <Label>Severity (1–5): <span className="text-primary font-semibold">{SEV_LABELS[form.severity]}</span></Label>
                <input type="range" min={1} max={5} value={form.severity} onChange={e => setForm(f => ({ ...f, severity: parseInt(e.target.value) }))} className="mt-1.5 w-full accent-primary" />
                <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                  {SEV_LABELS.slice(1).map(l => <span key={l}>{l}</span>)}
                </div>
              </div>
              <div>
                <Label>Likelihood (1–5): <span className="text-primary font-semibold">{LIK_LABELS[form.likelihood]}</span></Label>
                <input type="range" min={1} max={5} value={form.likelihood} onChange={e => setForm(f => ({ ...f, likelihood: parseInt(e.target.value) }))} className="mt-1.5 w-full accent-primary" />
                <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                  {LIK_LABELS.slice(1).map(l => <span key={l}>{l}</span>)}
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea className="mt-1.5 h-20 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Describe the risk scenario…" />
              </div>
              <div>
                <Label>Current Mitigation</Label>
                <Textarea className="mt-1.5 h-20 resize-none" value={form.mitigation} onChange={e => setForm(f => ({ ...f, mitigation: e.target.value }))} placeholder="Controls or mitigations in place…" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={addItem}>Add to Matrix</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card className="p-5 border-border/50 overflow-auto">
            <h2 className="font-semibold mb-4">Risk Matrix (Severity × Likelihood)</h2>
            <div className="min-w-[380px]">
              <div className="flex gap-1 mb-1 ml-14">
                {LIKELIHOODS.map(l => (
                  <div key={l} className="flex-1 text-center text-[10px] font-mono text-muted-foreground">{LIK_LABELS[l]}</div>
                ))}
              </div>
              {SEVERITIES.map(s => (
                <div key={s} className="flex gap-1 mb-1 items-center">
                  <div className="w-14 shrink-0 text-[10px] font-mono text-muted-foreground text-right pr-2 leading-tight">{SEV_LABELS[s]}</div>
                  {LIKELIHOODS.map(l => {
                    const score = rpn(s, l);
                    const cell = items.filter(r => r.severity === s && r.likelihood === l);
                    return (
                      <div key={l} className={cn("flex-1 min-h-[52px] rounded border text-[10px] font-mono flex flex-col items-center justify-center gap-0.5 p-1", cellColor(s, l))}>
                        <span className="font-bold text-sm opacity-60">{score}</span>
                        {cell.map(r => (
                          <span key={r.id} className="truncate w-full text-center font-semibold text-[9px] leading-tight" title={r.name}>{r.name}</span>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="flex gap-4 mt-3 flex-wrap">
                {[{ label: "Low (1–4)", bg: "bg-emerald-400" }, { label: "Medium (5–9)", bg: "bg-amber-300" }, { label: "High (10–14)", bg: "bg-amber-400" }, { label: "Critical (15–25)", bg: "bg-red-500" }].map(({ label, bg }) => (
                  <div key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className={cn("w-3 h-3 rounded-sm", bg)} /> {label}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            <h2 className="font-semibold">Risk Register ({items.length} items)</h2>
            {items.length === 0 && (
              <Card className="p-8 border-dashed border-border/50 flex flex-col items-center gap-2 text-center">
                <LayoutGrid className="w-8 h-8 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No risks added yet. Click "Add Risk" to start.</p>
              </Card>
            )}
            {[...items].sort((a, b) => rpn(b.severity, b.likelihood) - rpn(a.severity, a.likelihood)).map(r => {
              const score = rpn(r.severity, r.likelihood);
              const level = riskLevel(score);
              const isExpanded = expandedId === r.id;
              return (
                <Card key={r.id} className={cn("border overflow-hidden transition-all", level.border)}>
                  <div className="flex items-center gap-3 p-3 cursor-pointer hover:bg-secondary/20 transition-colors" onClick={() => setExpandedId(isExpanded ? null : r.id)}>
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0", level.bg)}>{score}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{r.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={cn("text-xs font-mono font-bold", level.color)}>{level.label}</span>
                        <span className="text-xs text-muted-foreground font-mono">S:{r.severity} × L:{r.likelihood}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={e => { e.stopPropagation(); removeItem(r.id); }} className="text-muted-foreground hover:text-destructive transition-colors p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-border/30 bg-secondary/10 space-y-2">
                      {r.description && <div><p className="text-xs text-muted-foreground font-mono uppercase tracking-wide">Description</p><p className="text-sm mt-0.5">{r.description}</p></div>}
                      {r.mitigation && <div><p className="text-xs text-muted-foreground font-mono uppercase tracking-wide">Mitigation</p><p className="text-sm mt-0.5 text-emerald-700 dark:text-emerald-400">{r.mitigation}</p></div>}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        <Card className="p-5 border-border/50">
          <h2 className="font-semibold mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Summary Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(["Critical", "High", "Medium", "Low"] as const).map(l => {
              const count = items.filter(r => riskLevel(rpn(r.severity, r.likelihood)).label === l).length;
              const level = riskLevel(l === "Critical" ? 20 : l === "High" ? 12 : l === "Medium" ? 6 : 2);
              return (
                <div key={l} className={cn("p-3 rounded-lg border", level.border)}>
                  <p className={cn("text-xs font-mono font-bold", level.color)}>{l}</p>
                  <p className="text-3xl font-bold mt-1">{count}</p>
                  <p className="text-xs text-muted-foreground">risks</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </Layout>
  );
}
