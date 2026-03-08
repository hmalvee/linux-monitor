import { LogEntry } from "@/data/mockData";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "./StatusBadge";

interface LogDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: LogEntry | null;
  logSource?: string;
}

export function LogDetailDialog({
  open,
  onOpenChange,
  log,
  logSource,
}: LogDetailDialogProps) {
  if (!log) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold flex items-center gap-2 flex-wrap">
            <span>Log Details</span>
            {logSource && (
              <span className="text-xs font-normal text-muted-foreground">
                {logSource}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Summary */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
              Summary
            </p>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <StatusBadge status={log.level} label={log.level} />
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs font-mono text-foreground">{log.source}</span>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs text-muted-foreground">{log.timestamp}</span>
            </div>
            <p className="text-sm text-foreground line-clamp-2">{log.message}</p>
          </div>

          {/* Message */}
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
              Full message
            </p>
            <pre className="text-xs font-mono bg-secondary/50 rounded p-3 overflow-x-auto max-h-32 overflow-y-auto whitespace-pre-wrap break-words border border-border">
              {log.message}
            </pre>
          </div>

          {/* Details */}
          {log.details && (
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                Details
              </p>
              <pre className="text-xs font-mono bg-warning/5 text-warning rounded p-3 overflow-x-auto max-h-24 overflow-y-auto whitespace-pre-wrap break-words border border-warning/20">
                {log.details}
              </pre>
            </div>
          )}

          {/* Raw fields */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between gap-4 py-1.5 text-muted-foreground border-b border-border/50">
              <span>Level</span>
              <span className="text-foreground font-medium">{log.level}</span>
            </div>
            <div className="flex justify-between gap-4 py-1.5 text-muted-foreground border-b border-border/50">
              <span>Source</span>
              <span className="text-foreground font-mono">{log.source}</span>
            </div>
            <div className="flex justify-between gap-4 py-1.5 text-muted-foreground border-b border-border/50 col-span-2">
              <span>Timestamp</span>
              <span className="text-foreground font-mono">{log.timestamp}</span>
            </div>
            <div className="flex justify-between gap-4 py-1.5 text-muted-foreground border-b border-border/50 col-span-2">
              <span>ID</span>
              <span className="text-foreground font-mono text-[10px] truncate">{log.id}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
