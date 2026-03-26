import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  valueColor?: string;
  borderColor?: string;
  bgColor?: string;
  footer?: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon,
  valueColor,
  borderColor,
  bgColor,
  footer,
  className,
}: StatCardProps) {
  return (
    <Card className={cn(
      "p-5 shadow-sm flex flex-col gap-1",
      borderColor,
      bgColor,
      className
    )}>
      {icon && <div className="mb-1">{icon}</div>}
      <p className={cn("text-3xl font-bold font-mono leading-none", valueColor ?? "text-foreground")}>
        {value}
      </p>
      <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      {footer && <div className="mt-2">{footer}</div>}
    </Card>
  );
}
