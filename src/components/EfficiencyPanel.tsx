import { TrendingDown, Info, AlertTriangle } from "lucide-react";

interface EfficiencyHint {
  type: string;
  severity: "info" | "warn";
  title: string;
  description: string;
}

interface EfficiencyPanelProps {
  efficiency: EfficiencyHint[] | null;
}

export function EfficiencyPanel({ efficiency }: EfficiencyPanelProps) {
  if (!efficiency || efficiency.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Compute Efficiency</h3>
        </div>
        <div className="px-4 py-4 text-center">
          <p className="text-xs text-muted-foreground">No optimization hints</p>
          <p className="text-[10px] text-muted-foreground mt-1">
            Resources appear well utilized
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-3 flex items-center gap-2">
        <TrendingDown className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Compute Efficiency</h3>
      </div>
      <div className="px-4 py-3 space-y-2">
        <p className="text-[11px] text-muted-foreground mb-3">
          Cost optimization & rightsizing hints
        </p>
        {efficiency.map((h, i) => (
          <div
            key={i}
            className={`flex items-start gap-2 p-3 rounded-md border ${
              h.severity === "warn"
                ? "border-warning/30 bg-warning/5"
                : "border-info/30 bg-info/5"
            }`}
          >
            {h.severity === "warn" ? (
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-medium text-foreground">{h.title}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{h.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
