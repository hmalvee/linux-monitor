import { ShieldAlert } from "lucide-react";

interface RootProc {
  pid?: number;
  name?: string;
  user?: string;
  cpu?: number;
  memory_mb?: number;
}

interface RootProcessesData {
  root_count?: number;
  processes?: RootProc[];
}

interface RootProcessesPanelProps {
  data: RootProcessesData | null;
  onProcessClick?: (pid: number) => void;
}

export function RootProcessesPanel({ data, onProcessClick }: RootProcessesPanelProps) {
  if (!data) return null;

  const count = data.root_count ?? 0;
  const procs = data.processes ?? [];

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-warning" />
          <h3 className="text-sm font-semibold text-foreground">Root Processes</h3>
        </div>
        <span className="text-xs font-mono text-warning bg-warning/10 px-2 py-0.5 rounded">
          {count} running as root
        </span>
      </div>
      <p className="text-[10px] text-muted-foreground px-4 pt-2">
        Many processes as root = security risk. Click a row for details.
      </p>
      <div className="overflow-x-auto max-h-64 overflow-y-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground uppercase tracking-wider">
              <th className="text-left px-4 py-2">PID</th>
              <th className="text-left px-4 py-2">Process</th>
              <th className="text-left px-4 py-2">User</th>
              <th className="text-left px-4 py-2">CPU</th>
              <th className="text-left px-4 py-2">Memory</th>
            </tr>
          </thead>
          <tbody>
            {procs.slice(0, 25).map((p, i) => (
              <tr
                key={p.pid ?? i}
                onClick={() => p.pid && onProcessClick?.(p.pid)}
                className={`border-b border-border/50 hover:bg-secondary/30 ${p.pid && onProcessClick ? "cursor-pointer" : ""}`}
              >
                <td className="px-4 py-2 font-mono">{p.pid ?? "—"}</td>
                <td className="px-4 py-2 truncate max-w-[140px]" title={p.name}>{p.name ?? "—"}</td>
                <td className="px-4 py-2">
                  <span className="text-warning font-medium">{p.user ?? "root"}</span>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{p.cpu ?? 0}%</td>
                <td className="px-4 py-2 text-muted-foreground">{p.memory_mb ?? 0} MB</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
