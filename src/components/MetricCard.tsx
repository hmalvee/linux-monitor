import { SystemMetric } from "@/data/mockData";

export function MetricCard({ label, value, max, unit }: SystemMetric) {
  const percentage = (value / max) * 100;
  const isHigh = percentage > 80;
  const isMedium = percentage > 50;

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className={`text-sm font-semibold ${isHigh ? 'text-destructive' : isMedium ? 'text-warning' : 'text-primary'}`}>
          {value}{unit}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isHigh ? 'bg-destructive' : isMedium ? 'bg-warning' : 'bg-primary'
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}
