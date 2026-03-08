import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: 'running' | 'stopped' | 'failed' | 'inactive' | 'info' | 'warning' | 'error' | 'critical' | 'low' | 'medium' | 'high';
  label?: string;
}

const statusStyles: Record<string, string> = {
  running: 'bg-success/15 text-success border-success/30',
  stopped: 'bg-muted text-muted-foreground border-border',
  failed: 'bg-destructive/15 text-destructive border-destructive/30',
  inactive: 'bg-muted text-muted-foreground border-border',
  info: 'bg-info/15 text-info border-info/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  error: 'bg-destructive/15 text-destructive border-destructive/30',
  critical: 'bg-destructive/20 text-destructive border-destructive/40',
  low: 'bg-info/15 text-info border-info/30',
  medium: 'bg-warning/15 text-warning border-warning/30',
  high: 'bg-destructive/15 text-destructive border-destructive/30',
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium uppercase tracking-wider",
      statusStyles[status]
    )}>
      <span className={cn(
        "h-1.5 w-1.5 rounded-full",
        status === 'running' && 'bg-success pulse-dot',
        status === 'stopped' && 'bg-muted-foreground',
        status === 'failed' && 'bg-destructive pulse-dot',
        status === 'inactive' && 'bg-muted-foreground',
        ['info', 'low'].includes(status) && 'bg-info',
        ['warning', 'medium'].includes(status) && 'bg-warning',
        ['error', 'high'].includes(status) && 'bg-destructive',
        status === 'critical' && 'bg-destructive pulse-dot',
      )} />
      {label || status}
    </span>
  );
}
