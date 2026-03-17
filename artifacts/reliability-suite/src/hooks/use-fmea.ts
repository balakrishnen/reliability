import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateFmeaStudy as useApiCreate, 
  useDeleteFmeaStudy as useApiDelete,
  useAddFmeaFailureMode as useApiAddMode,
  useUpdateFmeaFailureMode as useApiUpdateMode,
  useDeleteFmeaFailureMode as useApiDeleteMode,
  getListFmeaStudiesQueryKey,
  getGetFmeaStudyQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useFmeaMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useApiCreate({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFmeaStudiesQueryKey() });
        toast({ title: "Success", description: "FMEA Study created." });
      }
    }
  });

  const addModeMutation = useApiAddMode({
    mutation: {
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: getGetFmeaStudyQueryKey(variables.id) });
        toast({ title: "Success", description: "Failure mode added." });
      }
    }
  });

  const updateModeMutation = useApiUpdateMode({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetFmeaStudyQueryKey(data.studyId) });
        toast({ title: "Success", description: "Failure mode updated." });
      }
    }
  });

  const deleteModeMutation = useApiDeleteMode({
    mutation: {
      onSuccess: () => {
        // We'd need studyId to invalidate specific study, but invalidating all FMEA lists is safe enough
        queryClient.invalidateQueries({ queryKey: getListFmeaStudiesQueryKey() });
        queryClient.invalidateQueries({ queryKey: ['/api/fmea'] });
        toast({ title: "Success", description: "Failure mode deleted." });
      }
    }
  });

  return { 
    createStudy: createMutation.mutateAsync, 
    addMode: addModeMutation.mutateAsync,
    updateMode: updateModeMutation.mutateAsync,
    deleteMode: deleteModeMutation.mutateAsync
  };
}
