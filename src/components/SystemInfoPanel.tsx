import { Clock, Thermometer, Package } from "lucide-react";

interface SystemInfoPanelProps {
  uptime: string | null;
  systemTemp: number | null;
  pendingUpdates: number | null;
}

export function SystemInfoPanel({ uptime, systemTemp, pendingUpdates }: SystemInfoPanelProps) {
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2">
        <h3 className="text-sm font-semibold text-foreground">System</h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">Uptime, temperature, package updates</p>
      </div>
      <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-md border border-border bg-secondary/30 px-3 py-2 flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary shrink-0" />
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">Uptime</p>
            <p className="text-sm font-mono font-medium">{uptime ?? "—"}</p>
          </div>
        </div>
        <div className="rounded-md border border-border bg-secondary/30 px-3 py-2 flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-primary shrink-0" />
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">CPU temp</p>
            <p className="text-sm font-mono font-medium">
              {systemTemp != null ? `${systemTemp} °C` : "—"}
            </p>
          </div>
        </div>
        <div className="rounded-md border border-border bg-secondary/30 px-3 py-2 flex items-center gap-2">
          <Package className="w-4 h-4 text-primary shrink-0" />
          <div>
            <p className="text-[10px] text-muted-foreground uppercase">Updates</p>
            <p className={`text-sm font-mono font-medium ${(pendingUpdates ?? 0) > 0 ? "text-warning" : ""}`}>
              {pendingUpdates != null ? pendingUpdates : "—"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
