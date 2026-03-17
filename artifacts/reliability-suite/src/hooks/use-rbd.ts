import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateRbdDiagram as useApiCreate, 
  useUpdateRbdDiagram as useApiUpdate,
  useDeleteRbdDiagram as useApiDelete,
  useComputeRbdDiagram as useApiCompute,
  getListRbdDiagramsQueryKey,
  getGetRbdDiagramQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useRbdMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useApiCreate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRbdDiagramsQueryKey() });
        toast({ title: "Success", description: "RBD created successfully." });
      }
    }
  });

  const updateMutation = useApiUpdate({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetRbdDiagramQueryKey(variables.id) });
        toast({ title: "Success", description: "RBD updated." });
      }
    }
  });

  const computeMutation = useApiCompute({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetRbdDiagramQueryKey(variables.id) });
        toast({ title: "Success", description: "System reliability computed." });
      }
    }
  });

  const deleteMutation = useApiDelete({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRbdDiagramsQueryKey() });
        toast({ title: "Success", description: "RBD deleted." });
      }
    }
  });

  return { 
    createRbd: createMutation.mutateAsync, 
    updateRbd: updateMutation.mutateAsync,
    computeRbd: computeMutation.mutateAsync,
    isComputing: computeMutation.isPending,
    deleteRbd: deleteMutation.mutateAsync
  };
}
