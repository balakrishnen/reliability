import { useListProjects } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Folder } from "lucide-react";

interface ProjectFilterProps {
  value: number | undefined;
  onChange: (projectId: number | undefined) => void;
}

export function ProjectFilter({ value, onChange }: ProjectFilterProps) {
  const { data: projects, isLoading } = useListProjects();

  return (
    <Select
      value={value ? String(value) : "all"}
      onValueChange={v => onChange(v === "all" ? undefined : Number(v))}
    >
      <SelectTrigger className="h-9 min-w-[180px] max-w-[240px] text-xs border-border/60 bg-background gap-1.5">
        <div className="flex items-center gap-1.5 overflow-hidden">
          <Folder className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <SelectValue placeholder="All Projects" />
        </div>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all" className="text-xs">
          <span className="text-muted-foreground">All Projects</span>
        </SelectItem>
        {!isLoading && projects?.map(p => (
          <SelectItem key={p.id} value={String(p.id)} className="text-xs">
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
