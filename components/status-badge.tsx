import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-white dark:border-green-800",
  PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900 dark:text-white dark:border-yellow-800",
  FROZEN: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-white dark:border-blue-800",
  SOLD: "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900 dark:text-white dark:border-purple-800",
  ARCHIVED: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-white dark:border-red-800",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(STATUS_COLORS[status], className)}
    >
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
