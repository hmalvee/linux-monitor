import { History } from "lucide-react";

interface LastLogin {
  user: string;
  tty: string;
  ip: string;
  hostname?: string;
  date: string;
}

interface LastLoginsPanelProps {
  logins: LastLogin[];
}

export function LastLoginsPanel({ logins }: LastLoginsPanelProps) {
  if (!logins || logins.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Last logins</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">No data</div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Last logins</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">{logins.length} login(s)</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-left px-4 py-2 font-medium">User</th>
              <th className="text-left px-4 py-2 font-medium">TTY</th>
              <th className="text-left px-4 py-2 font-medium">IP</th>
              <th className="text-left px-4 py-2 font-medium">Hostname</th>
              <th className="text-left px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {logins.map((l, i) => (
              <tr key={`${l.user}-${l.ip}-${i}`} className="border-b border-border/50 hover:bg-secondary/30">
                <td className="px-4 py-2 font-mono">{l.user}</td>
                <td className="px-4 py-2 font-mono text-muted-foreground">{l.tty}</td>
                <td className="px-4 py-2 font-mono">{l.ip}</td>
                <td className="px-4 py-2 text-muted-foreground">{l.hostname || "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">{l.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
