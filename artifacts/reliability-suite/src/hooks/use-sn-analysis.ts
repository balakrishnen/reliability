import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const BASE = "/api";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", Accept: "application/json", ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err?.message ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

export interface SnAnalysis {
  id: number;
  projectId: number | null;
  name: string;
  description: string | null;
  material: string | null;
  method: string;
  cycleLimit: number | null;
  k: number | null;
  nd: number | null;
  sd: number | null;
  ts: number | null;
  tn: number | null;
  dataPointsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SnDataPoint {
  id?: number;
  analysisId?: number;
  load: number;
  cycles: number;
  runout: boolean;
}

export interface SnAnalysisDetail extends SnAnalysis {
  dataPoints: SnDataPoint[];
}

export interface SnComputeResult {
  k: number;
  nd: number;
  sd: number;
  ts?: number;
  tn?: number;
  method: string;
  wohlerCurve: { cycles: number; stress: number }[];
  probabilityBands?: { cycles: number; p10: number; p50: number; p90: number }[];
  failureProbability?: number;
  engine: string;
}

const KEY_LIST = ["sn-analysis-list"];
const KEY_DETAIL = (id: number) => ["sn-analysis-detail", id];

export function useListSnAnalyses() {
  return useQuery<SnAnalysis[]>({
    queryKey: KEY_LIST,
    queryFn: () => apiFetch(`${BASE}/sn-analysis`),
  });
}

export function useGetSnAnalysis(id: number) {
  return useQuery<SnAnalysisDetail>({
    queryKey: KEY_DETAIL(id),
    queryFn: () => apiFetch(`${BASE}/sn-analysis/${id}`),
    enabled: !!id,
  });
}

export function useSnMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: (data: { name: string; projectId?: number; description?: string; material?: string }) =>
      apiFetch<SnAnalysis>(`${BASE}/sn-analysis`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_LIST });
      toast({ title: "Success", description: "S-N analysis created." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<SnAnalysis & { dataPoints: SnDataPoint[] }> }) =>
      apiFetch<SnAnalysisDetail>(`${BASE}/sn-analysis/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: KEY_DETAIL(vars.id) });
      qc.invalidateQueries({ queryKey: KEY_LIST });
      toast({ title: "Saved", description: "Analysis data saved." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const computeMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch<SnComputeResult>(`${BASE}/sn-analysis/${id}/compute`, { method: "POST" }),
    onSuccess: (_d, id) => {
      qc.invalidateQueries({ queryKey: KEY_DETAIL(id) });
      qc.invalidateQueries({ queryKey: KEY_LIST });
      toast({ title: "Computed", description: "S-N curve fitted successfully." });
    },
    onError: (e: Error) => toast({ title: "Compute failed", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch<void>(`${BASE}/sn-analysis/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_LIST });
      toast({ title: "Deleted", description: "Analysis removed." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return {
    createAnalysis: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateAnalysis: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    computeAnalysis: computeMutation.mutateAsync,
    isComputing: computeMutation.isPending,
    deleteAnalysis: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
