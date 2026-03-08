import { Network } from "lucide-react";

interface ListeningPort {
  port?: number;
  ip?: string;
  pid?: number;
  process?: string;
  user?: string;
  is_root?: boolean;
}

interface ListeningPortsPanelProps {
  data: { ports?: ListeningPort[] } | null;
  onProcessClick?: (pid: number) => void;
}

export function ListeningPortsPanel({ data, onProcessClick }: ListeningPortsPanelProps) {
  const ports = data?.ports ?? [];
  if (ports.length === 0) return null;

  const rootPorts = ports.filter((p) => p.is_root).length;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Listening Ports</h3>
        </div>
        {rootPorts > 0 && (
          <span className="text-[10px] text-warning bg-warning/10 px-2 py-0.5 rounded">
            {rootPorts} as root
          </span>
        )}
      </div>
      <div className="overflow-x-auto max-h-48 overflow-y-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground uppercase tracking-wider">
              <th className="text-left px-4 py-2">Port</th>
              <th className="text-left px-4 py-2">Process</th>
              <th className="text-left px-4 py-2">User</th>
            </tr>
          </thead>
          <tbody>
            {ports.slice(0, 20).map((p, i) => (
              <tr
                key={`${p.port}-${p.pid ?? i}`}
                onClick={() => p.pid && onProcessClick?.(p.pid)}
                className={`border-b border-border/50 hover:bg-secondary/30 ${p.pid && onProcessClick ? "cursor-pointer" : ""}`}
              >
                <td className="px-4 py-2 font-mono">{p.port ?? "—"}</td>
                <td className="px-4 py-2 truncate max-w-[140px]" title={p.process}>{p.process ?? p.pid ?? "—"}</td>
                <td className="px-4 py-2">
                  {p.is_root ? (
                    <span className="text-warning font-medium">{p.user ?? "root"}</span>
                  ) : (
                    <span className="text-muted-foreground">{p.user ?? "—"}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
