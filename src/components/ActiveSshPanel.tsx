import { Terminal } from "lucide-react";

export interface SshSession {
  user: string;
  tty: string;
  login_time: string;
  idle: string;
  what: string;
  ip: string;
  hostname?: string;
}

interface ActiveSshPanelProps {
  sessions: SshSession[];
  onSessionClick?: (session: SshSession) => void;
}

export function ActiveSshPanel({ sessions, onSessionClick }: ActiveSshPanelProps) {
  if (!sessions || sessions.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Active SSH sessions</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">No active sessions</div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Active SSH sessions</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {sessions.length} session(s){onSessionClick ? " · click for details" : ""}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-left px-4 py-2 font-medium">User</th>
              <th className="text-left px-4 py-2 font-medium">TTY</th>
              <th className="text-left px-4 py-2 font-medium">IP</th>
              <th className="text-left px-4 py-2 font-medium">Hostname</th>
              <th className="text-left px-4 py-2 font-medium">Login</th>
              <th className="text-left px-4 py-2 font-medium">Idle</th>
              <th className="text-left px-4 py-2 font-medium">What</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s, i) => (
              <tr
                key={`${s.user}-${s.tty}-${i}`}
                onClick={() => onSessionClick?.(s)}
                className={`border-b border-border/50 hover:bg-secondary/30 ${onSessionClick ? "cursor-pointer" : ""}`}
              >
                <td className="px-4 py-2 font-mono">{s.user}</td>
                <td className="px-4 py-2 font-mono text-muted-foreground">{s.tty}</td>
                <td className="px-4 py-2 font-mono">{s.ip}</td>
                <td className="px-4 py-2 text-muted-foreground">{s.hostname || "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">{s.login_time}</td>
                <td className="px-4 py-2 text-muted-foreground">{s.idle}</td>
                <td className="px-4 py-2 truncate max-w-[120px]" title={s.what}>{s.what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
