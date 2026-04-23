import { useEffect, useState } from "react";
import { Save, FolderOpen, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

export interface ToolArtifact {
  id: number;
  projectId: number | null;
  toolType: string;
  name: string;
  description: string | null;
  config: Record<string, unknown>;
  results: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

interface Project {
  id: number;
  name: string;
}

interface Props {
  toolType: string;
  toolLabel: string;
  // Snapshot of current tool state — captured when user clicks Save.
  getCurrentSnapshot: () => { config: Record<string, unknown>; results: Record<string, unknown> | null };
  // Restore the tool's UI from a previously-saved artifact.
  onLoad: (artifact: ToolArtifact) => void;
  // Optional default name suggestion.
  suggestedName?: string;
}

export function ToolArtifactToolbar({
  toolType,
  toolLabel,
  getCurrentSnapshot,
  onLoad,
  suggestedName,
}: Props) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [savedList, setSavedList] = useState<ToolArtifact[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [lastSavedId, setLastSavedId] = useState<number | null>(null);
  // When the user explicitly clicks "Save as new" we force a POST even if lastSavedId is set.
  const [forceNew, setForceNew] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/projects`)
      .then(r => r.json())
      .then((data: Project[]) => setProjects(data))
      .catch(() => {});
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolType]);

  function refreshList() {
    fetch(`${API_BASE}/tool-artifacts?toolType=${toolType}`)
      .then(r => r.json())
      .then((data: ToolArtifact[]) => setSavedList(data))
      .catch(() => {});
  }

  function openSave(asNew = false) {
    setForceNew(asNew);
    if (lastSavedId !== null && !asNew) {
      // Updating an existing artifact — keep current name/desc/project from the loaded record.
      const existing = savedList.find(a => a.id === lastSavedId);
      if (existing) {
        setName(existing.name);
        setDescription(existing.description ?? "");
        setProjectId(existing.projectId != null ? String(existing.projectId) : "");
      }
    } else {
      setName(suggestedName ?? `${toolLabel} ${format(new Date(), "MMM d HH:mm")}`);
      setDescription("");
      // Keep projectId so consecutive new saves stay in the same project context.
    }
    setSaveOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const snap = getCurrentSnapshot();
      const body = {
        toolType,
        name: name.trim() || `${toolLabel} ${format(new Date(), "MMM d HH:mm")}`,
        description: description.trim() || null,
        projectId: projectId ? Number(projectId) : null,
        config: snap.config,
        results: snap.results,
      };
      const isUpdate = lastSavedId !== null && !forceNew;
      const res = await fetch(
        isUpdate ? `${API_BASE}/tool-artifacts/${lastSavedId}` : `${API_BASE}/tool-artifacts`,
        {
          method: isUpdate ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      if (!res.ok) throw new Error(await res.text());
      const saved = await res.json() as ToolArtifact;
      setLastSavedId(saved.id);
      toast({
        title: isUpdate ? "Updated" : "Saved to project",
        description: projectId
          ? `${saved.name} — ${projects.find(p => p.id === Number(projectId))?.name ?? "project"}`
          : `${saved.name} — global library`,
      });
      setSaveOpen(false);
      refreshList();
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleLoadOne(art: ToolArtifact) {
    try {
      // Re-fetch to make sure we have the latest persisted version.
      const res = await fetch(`${API_BASE}/tool-artifacts/${art.id}`);
      const fresh = await res.json() as ToolArtifact;
      onLoad(fresh);
      setLastSavedId(fresh.id);
      // Hydrate dialog metadata so a subsequent Update preserves project / name / description.
      setName(fresh.name);
      setDescription(fresh.description ?? "");
      setProjectId(fresh.projectId != null ? String(fresh.projectId) : "");
      toast({ title: "Loaded", description: fresh.name });
    } catch (e) {
      toast({
        title: "Load failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" data-testid="button-load-artifact">
              <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
              Load saved
              {savedList.length > 0 && (
                <span className="ml-1.5 rounded bg-muted px-1.5 text-[10px] font-mono">{savedList.length}</span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
            <DropdownMenuLabel className="text-xs">Saved {toolLabel} analyses</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {savedList.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                No saved {toolLabel} analyses yet.
              </div>
            ) : (
              savedList.map(art => {
                const proj = projects.find(p => p.id === art.projectId);
                return (
                  <DropdownMenuItem
                    key={art.id}
                    className="flex flex-col items-start gap-0.5 cursor-pointer"
                    onSelect={() => handleLoadOne(art)}
                    data-testid={`item-load-artifact-${art.id}`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="font-medium truncate">{art.name}</span>
                      {lastSavedId === art.id && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {proj ? proj.name : "Global library"} · {format(new Date(art.updatedAt), "MMM d, yyyy HH:mm")}
                    </span>
                  </DropdownMenuItem>
                );
              })
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {lastSavedId !== null && (
          <Button size="sm" variant="outline" onClick={() => openSave(true)} data-testid="button-save-as-new">
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Save as new
          </Button>
        )}
        <Button size="sm" onClick={() => openSave(false)} data-testid="button-save-artifact">
          <Save className="w-3.5 h-3.5 mr-1.5" />
          {lastSavedId !== null ? "Update saved" : "Save to project"}
        </Button>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {lastSavedId !== null && !forceNew ? `Update ${toolLabel} analysis` : `Save ${toolLabel} analysis`}
            </DialogTitle>
            <DialogDescription>
              Persist this analysis to a project so it appears on the project storyboard report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="artifact-name">Name</Label>
              <Input
                id="artifact-name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={`${toolLabel} analysis`}
                data-testid="input-artifact-name"
              />
            </div>
            <div>
              <Label htmlFor="artifact-desc">Description (optional)</Label>
              <Textarea
                id="artifact-desc"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="What does this analysis cover?"
                rows={3}
                data-testid="input-artifact-description"
              />
            </div>
            <div>
              <Label htmlFor="artifact-project">Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger id="artifact-project" data-testid="select-artifact-project">
                  <SelectValue placeholder="— Global library (no project) —" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] font-mono text-muted-foreground mt-1">
                Project-scoped analyses appear on that project's report. Global analyses are reusable across all projects.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} data-testid="button-confirm-save">
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              {lastSavedId !== null && !forceNew ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
