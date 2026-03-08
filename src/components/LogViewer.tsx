import { useState } from "react";
import { LogEntry } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";
import { ChevronDown, ChevronRight } from "lucide-react";

interface LogViewerProps {
  logs: LogEntry[];
  title: string;
  onLogClick?: (log: LogEntry, source?: string) => void;
}

export function LogViewer({ logs, title, onLogClick }: LogViewerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const filtered = filter === 'all' ? logs : logs.filter(l => l.level === filter);

  return (
    <div className="rounded-md border border-border bg-card terminal-glow overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <h3 className="text-sm font-sans font-semibold text-foreground">{title}</h3>
        <div className="flex gap-1">
          {['all', 'info', 'warning', 'error', 'critical'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 py-0.5 text-[10px] rounded uppercase tracking-wider transition-colors ${
                filter === f
                  ? 'bg-primary/20 text-primary border border-primary/30'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {onLogClick && (
        <p className="text-[10px] text-muted-foreground px-4 pb-2">
          Click a row for detailed summary
        </p>
      )}
      <div className="max-h-64 overflow-y-auto scrollbar-thin">
        {filtered.map(log => (
          <div key={log.id} className="border-b border-border/50 last:border-0">
            <button
              onClick={() =>
                onLogClick
                  ? onLogClick(log, title)
                  : setExpandedId(expandedId === log.id ? null : log.id)
              }
              className={`w-full flex items-start gap-2 px-4 py-2 text-left hover:bg-secondary/50 transition-colors text-xs ${onLogClick ? "cursor-pointer" : ""}`}
            >
              {log.details ? (
                expandedId === log.id ? <ChevronDown className="w-3 h-3 mt-0.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="w-3 h-3 mt-0.5 shrink-0 text-muted-foreground" />
              ) : <span className="w-3 shrink-0" />}
              <span className="text-muted-foreground shrink-0 w-[130px]">{log.timestamp}</span>
              <span className="shrink-0"><StatusBadge status={log.level} /></span>
              <span className="text-muted-foreground shrink-0 w-[80px]">[{log.source}]</span>
              <span className="text-foreground truncate">{log.message}</span>
            </button>
            {expandedId === log.id && log.details && (
              <div className="px-4 pb-2 pl-12 text-xs text-warning/80 font-mono">
                └─ {log.details}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
