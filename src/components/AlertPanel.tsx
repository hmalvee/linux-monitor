import { useState, useEffect } from "react";
import { SecurityAlert } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";
import { Shield, CheckCircle } from "lucide-react";

interface AlertPanelProps {
  alerts: SecurityAlert[];
}

export function AlertPanel({ alerts: initialAlerts }: AlertPanelProps) {
  const [alerts, setAlerts] = useState<SecurityAlert[]>(initialAlerts);
  useEffect(() => { setAlerts(initialAlerts); }, [initialAlerts]);
  const [showResolved, setShowResolved] = useState(false);

  const displayed = showResolved ? alerts : alerts.filter(a => !a.resolved);
  const unresolvedCount = alerts.filter(a => !a.resolved).length;

  const resolve = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));
  };

  return (
    <div className="rounded-md border border-border bg-card terminal-glow overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-sans font-semibold text-foreground">Security Alerts</h3>
          {unresolvedCount > 0 && (
            <span className="bg-destructive/20 text-destructive text-[10px] px-1.5 py-0.5 rounded font-semibold">
              {unresolvedCount}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowResolved(!showResolved)}
          className="text-[10px] text-muted-foreground hover:text-foreground uppercase tracking-wider transition-colors"
        >
          {showResolved ? 'Hide Resolved' : 'Show All'}
        </button>
      </div>
      <div className="max-h-80 overflow-y-auto divide-y divide-border/30">
        {displayed.map(alert => (
          <div key={alert.id} className={`px-4 py-3 ${alert.resolved ? 'opacity-50' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status={alert.severity} label={alert.severity} />
                  <span className="text-xs text-foreground font-medium truncate">{alert.title}</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{alert.description}</p>
                <span className="text-[10px] text-muted-foreground mt-1 block">{alert.timestamp}</span>
              </div>
              {!alert.resolved && (
                <button
                  onClick={() => resolve(alert.id)}
                  className="shrink-0 text-muted-foreground hover:text-success transition-colors"
                  title="Mark as resolved"
                >
                  <CheckCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
