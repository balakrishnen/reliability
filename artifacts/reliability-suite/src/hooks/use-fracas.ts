import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateFracasReport as useApiCreate, 
  useUpdateFracasReport as useApiUpdate,
  useDeleteFracasReport as useApiDelete,
  getListFracasReportsQueryKey,
  getGetFracasReportQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useFracasMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useApiCreate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFracasReportsQueryKey() });
        toast({ title: "Success", description: "FRACAS report created." });
      }
    }
  });

  const updateMutation = useApiUpdate({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetFracasReportQueryKey(variables.id) });
        queryClient.invalidateQueries({ queryKey: getListFracasReportsQueryKey() });
        toast({ title: "Success", description: "FRACAS report updated." });
      }
    }
  });

  return { 
    createReport: createMutation.mutateAsync, 
    updateReport: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending
  };
}
