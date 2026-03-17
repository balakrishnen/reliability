import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateLifeDataAnalysis as useApiCreate, 
  useUpdateLifeDataAnalysis as useApiUpdate,
  useDeleteLifeDataAnalysis as useApiDelete,
  useComputeLifeDataAnalysis as useApiCompute,
  getListLifeDataAnalysesQueryKey,
  getGetLifeDataAnalysisQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useLifeDataMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useApiCreate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeDataAnalysesQueryKey() });
        toast({ title: "Success", description: "Analysis created successfully." });
      }
    }
  });

  const updateMutation = useApiUpdate({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetLifeDataAnalysisQueryKey(variables.id) });
        queryClient.invalidateQueries({ queryKey: getListLifeDataAnalysesQueryKey() });
        toast({ title: "Success", description: "Data saved." });
      }
    }
  });

  const computeMutation = useApiCompute({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetLifeDataAnalysisQueryKey(variables.id) });
        toast({ title: "Success", description: "Analysis computed successfully." });
      }
    }
  });

  const deleteMutation = useApiDelete({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeDataAnalysesQueryKey() });
        toast({ title: "Success", description: "Analysis deleted." });
      }
    }
  });

  return { 
    createAnalysis: createMutation.mutateAsync, 
    isCreating: createMutation.isPending,
    updateAnalysis: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    computeAnalysis: computeMutation.mutateAsync,
    isComputing: computeMutation.isPending,
    deleteAnalysis: deleteMutation.mutateAsync
  };
}
