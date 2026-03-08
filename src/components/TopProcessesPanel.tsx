import { Activity } from "lucide-react";

interface TopProc {
  pid?: number;
  name?: string;
  user?: string;
  memory_mb?: number;
  is_root?: boolean;
}

interface TopProcessesData {
  processes?: TopProc[];
}

interface TopProcessesPanelProps {
  data: TopProcessesData | null;
  onProcessClick?: (pid: number) => void;
}

export function TopProcessesPanel({ data, onProcessClick }: TopProcessesPanelProps) {
  if (!data?.processes?.length) return null;

  const procs = data.processes;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Top Processes (by memory)</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">Click row for details</span>
      </div>
      <div className="overflow-x-auto max-h-48 overflow-y-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground uppercase tracking-wider">
              <th className="text-left px-4 py-2">Process</th>
              <th className="text-left px-4 py-2">User</th>
              <th className="text-left px-4 py-2">Memory</th>
            </tr>
          </thead>
          <tbody>
            {procs.map((p, i) => (
              <tr
                key={p.pid ?? i}
                onClick={() => p.pid && onProcessClick?.(p.pid)}
                className={`border-b border-border/50 hover:bg-secondary/30 ${p.pid && onProcessClick ? "cursor-pointer" : ""}`}
              >
                <td className="px-4 py-2 truncate max-w-[160px]" title={p.name}>{p.name ?? "—"}</td>
                <td className="px-4 py-2">
                  {p.is_root ? (
                    <span className="text-warning font-medium">{p.user}</span>
                  ) : (
                    <span className="text-muted-foreground">{p.user ?? "—"}</span>
                  )}
                </td>
                <td className="px-4 py-2 text-muted-foreground">{p.memory_mb ?? 0} MB</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
