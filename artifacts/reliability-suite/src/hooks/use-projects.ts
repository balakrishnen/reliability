import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateProject as useApiCreateProject, 
  useDeleteProject as useApiDeleteProject, 
  getListProjectsQueryKey 
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useProjectMutations() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useApiCreateProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        toast({ title: "Success", description: "Project created successfully." });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message || "Failed to create project", variant: "destructive" });
      }
    }
  });

  const deleteMutation = useApiDeleteProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        toast({ title: "Success", description: "Project deleted successfully." });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message || "Failed to delete project", variant: "destructive" });
      }
    }
  });

  return { 
    createProject: createMutation.mutate, 
    isCreating: createMutation.isPending,
    deleteProject: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending
  };
}
