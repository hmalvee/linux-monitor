import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface ProcessDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pid: number | null;
  agentUrl: string;
}

interface ProcessDetail {
  pid?: number;
  name?: string;
  username?: string;
  exe?: string;
  cwd?: string;
  cmdline?: string[];
  cmdline_str?: string;
  create_time?: number;
  status?: string;
  ppid?: number;
  num_threads?: number;
  cpu_percent?: number;
  memory_mb?: number;
  memory_percent?: number;
  uptime?: string;
  connections?: Array<{ type?: string; local?: string; remote?: string; status?: string }>;
  is_root?: boolean;
  error?: string;
}

export function ProcessDetailDialog({
  open,
  onOpenChange,
  pid,
  agentUrl,
}: ProcessDetailDialogProps) {
  const [detail, setDetail] = useState<ProcessDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !pid) return;
    if (!agentUrl) {
      setDetail({ error: "Agent not connected" });
      setLoading(false);
      return;
    }
    setLoading(true);
    setDetail(null);
    fetch(`${agentUrl}/api/processes/${pid}`, { signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((d) => setDetail(d))
      .catch(() => setDetail({ error: "Failed to load" }))
      .finally(() => setLoading(false));
  }, [open, pid, agentUrl]);

  if (!open) return null;

  const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex justify-between gap-4 py-1.5 text-xs border-b border-border/50 last:border-0">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-foreground text-right font-mono break-all">{value ?? "—"}</span>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Process Details {pid && `(PID ${pid})`}
          </DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detail?.error ? (
          <p className="text-sm text-destructive py-4">{detail.error}</p>
        ) : detail ? (
          <div className="space-y-4 pt-2">
            {/* Summary */}
            <div className="rounded-lg border border-border bg-secondary/30 p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                Summary
              </p>
              <p className="text-sm text-foreground font-medium">
                {detail.name ?? "—"} — running as{" "}
                <span className={detail.is_root ? "text-warning" : "text-primary"}>
                  {detail.username ?? "—"}
                </span>
                {detail.is_root && (
                  <span className="text-[10px] text-warning ml-2">(root)</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground mt-1 truncate" title={detail.exe}>
                {detail.exe ?? "(unknown executable)"}
              </p>
            </div>

            {/* Details */}
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                Details
              </p>
              <div className="space-y-0">
                <Row label="PID" value={detail.pid} />
                <Row label="Name" value={detail.name} />
                <Row label="User" value={detail.username} />
                <Row label="Status" value={detail.status} />
                <Row label="Parent PID" value={detail.ppid} />
                <Row label="Threads" value={detail.num_threads} />
                <Row label="CPU" value={detail.cpu_percent != null ? `${detail.cpu_percent}%` : null} />
                <Row label="Memory" value={detail.memory_mb != null ? `${detail.memory_mb} MB` : null} />
                <Row label="Uptime" value={detail.uptime} />
                <Row label="Working dir" value={detail.cwd} />
              </div>
            </div>

            {/* Command line */}
            {detail.cmdline_str && (
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                  Command line
                </p>
                <pre className="text-[10px] font-mono bg-secondary/50 rounded p-3 overflow-x-auto max-h-24 overflow-y-auto whitespace-pre-wrap break-all border border-border">
                  {detail.cmdline_str}
                </pre>
              </div>
            )}

            {/* Connections */}
            {detail.connections && detail.connections.length > 0 && (
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                  Connections ({detail.connections.length})
                </p>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {detail.connections.map((c, i) => (
                    <div
                      key={i}
                      className="text-[10px] font-mono bg-secondary/30 rounded px-2 py-1.5"
                    >
                      {c.local} → {c.remote ?? "—"} ({c.status})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
