import { Server } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

interface PM2Process {
  name: string;
  status: string;
  pid?: number;
  uptime?: string;
  memory?: number;
  cpu?: number;
  restarts?: number;
  user?: string;
}

interface PM2Data {
  available: boolean;
  processes: PM2Process[];
  error?: string;
}

interface PM2PanelProps {
  pm2: PM2Data | null;
  onProcessClick?: (pid: number) => void;
}

export function PM2Panel({ pm2, onProcessClick }: PM2PanelProps) {
  if (!pm2) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Server className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">PM2 Processes</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">No data — connect agent to view</div>
      </div>
    );
  }
  if (!pm2.available) {
    return (
      <div className="rounded-md border border-border bg-card terminal-glow overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Server className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-sans font-semibold text-foreground">PM2 Processes</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">
          PM2 not installed or no processes. Install: <code>npm i -g pm2</code>
        </div>
      </div>
    );
  }

  const processes = pm2.processes;
  const totalMem = processes.reduce((a, p) => a + (p.memory || 0), 0);
  const onlineCount = processes.filter((p) => p.status === "online").length;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">PM2 Processes</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {onlineCount}/{processes.length} online · {totalMem.toFixed(0)} MB total
        </span>
      </div>
      <div className="px-4 py-2 text-[10px] text-muted-foreground bg-secondary/30 border-b border-border">
        Node.js process manager. Click a row for process details.
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground uppercase tracking-wider">
              <th className="text-left px-4 py-2 font-medium">App</th>
              <th className="text-left px-4 py-2 font-medium">User</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
              <th className="text-left px-4 py-2 font-medium">PID</th>
              <th className="text-left px-4 py-2 font-medium">Uptime</th>
              <th className="text-left px-4 py-2 font-medium">Memory</th>
              <th className="text-left px-4 py-2 font-medium">CPU</th>
              <th className="text-left px-4 py-2 font-medium">Restarts</th>
            </tr>
          </thead>
          <tbody>
            {pm2.processes.map((proc) => (
              <tr
                key={`${proc.name}-${proc.pid ?? ""}`}
                onClick={() => proc.pid && onProcessClick?.(proc.pid)}
                className={`border-b border-border/30 hover:bg-secondary/50 transition-colors ${proc.pid && onProcessClick ? "cursor-pointer" : ""}`}
              >
                <td className="px-4 py-2 font-mono font-medium">{proc.name}</td>
                <td className="px-4 py-2 text-muted-foreground">{proc.user || "—"}</td>
                <td className="px-4 py-2">
                  <StatusBadge
                    status={proc.status === "online" ? "running" : proc.status === "stopped" ? "stopped" : "inactive"}
                    label={proc.status}
                  />
                </td>
                <td className="px-4 py-2 text-muted-foreground">{proc.pid ?? "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">{proc.uptime ?? "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {proc.memory != null ? `${proc.memory} MB` : "—"}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {proc.cpu != null ? `${proc.cpu}%` : "—"}
                </td>
                <td className="px-4 py-2 text-muted-foreground">{proc.restarts ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
