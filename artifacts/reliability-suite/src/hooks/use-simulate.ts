import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export type SimulateModule = "life-data" | "rbd" | "fmea" | "fracas" | "sn-analysis";

const INVALIDATE_KEYS: Record<SimulateModule, string[]> = {
  "life-data": ["/api/life-data"],
  "rbd": ["/api/rbd"],
  "fmea": ["/api/fmea"],
  "fracas": ["/api/fracas"],
  "sn-analysis": ["sn-analysis-list"],
};

async function postSimulate(module: SimulateModule): Promise<{ id?: number; ids?: number[] }> {
  const res = await fetch(`/api/simulate/${module}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err?.message ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export function useSimulate(module: SimulateModule) {
  const qc = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: () => postSimulate(module),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [INVALIDATE_KEYS[module]] });
      toast({
        title: "Demo data loaded",
        description: "Sample data added. Click any row to explore, or clear and enter your own.",
      });
    },
    onError: (e: Error) =>
      toast({ title: "Simulate failed", description: e.message, variant: "destructive" }),
  });
}
