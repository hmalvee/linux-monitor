import { HardDrive } from "lucide-react";

interface DiskInfo {
  device?: string;
  mount?: string;
  total_gb?: number;
  used_gb?: number;
  percent?: number;
  fstype?: string;
}

interface DiskUsagePanelProps {
  data: { disks?: DiskInfo[] } | null;
}

export function DiskUsagePanel({ data }: DiskUsagePanelProps) {
  const disks = data?.disks ?? [];
  if (disks.length === 0) return null;

  const totalUsed = disks.reduce((a, d) => a + (d.used_gb || 0), 0);
  const totalCapacity = disks.reduce((a, d) => a + (d.total_gb || 0), 0);

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Disk Usage</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {totalUsed.toFixed(1)} / {totalCapacity.toFixed(1)} GB total
        </span>
      </div>
      <div className="px-4 py-2 text-[10px] text-muted-foreground bg-secondary/30 border-b border-border">
        Partitions and mount points. Red = &gt;85%, Yellow = &gt;70%.
      </div>
      <div className="p-4 space-y-3">
        {disks.map((d, i) => {
          const pct = d.percent ?? 0;
          const isHigh = pct > 85;
          const isMed = pct > 70;
          return (
            <div key={d.mount ?? i} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-foreground">{d.mount ?? d.device ?? "—"}</span>
                <span className={isHigh ? "text-destructive" : isMed ? "text-warning" : "text-muted-foreground"}>
                  {d.used_gb ?? 0} / {d.total_gb ?? 0} GB ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isHigh ? "bg-destructive" : isMed ? "bg-warning" : "bg-primary"
                  }`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
