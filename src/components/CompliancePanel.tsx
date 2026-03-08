import { ClipboardCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ComplianceCheck {
  id: string;
  framework: string;
  title: string;
  status: "pass" | "fail" | "warn";
  recommendation?: string | null;
}

interface CompliancePanelProps {
  compliance: ComplianceCheck[] | null;
}

export function CompliancePanel({ compliance }: CompliancePanelProps) {
  if (!compliance) return null;
  if (compliance.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Compliance Readiness</h3>
        </div>
        <div className="px-4 py-6 text-center text-sm text-muted-foreground">
          No compliance checks available
        </div>
      </div>
    );
  }

  const passCount = compliance.filter((c) => c.status === "pass").length;
  const total = compliance.length;
  const score = total > 0 ? Math.round((passCount / total) * 100) : 0;

  const StatusIcon = ({ status }: { status: string }) => {
    if (status === "pass") return <CheckCircle2 className="w-4 h-4 text-success" />;
    if (status === "fail") return <XCircle className="w-4 h-4 text-destructive" />;
    return <AlertTriangle className="w-4 h-4 text-warning" />;
  };

  return (
    <TooltipProvider>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Compliance Readiness</h3>
          </div>
          <span className="text-xs font-mono text-primary">{score}%</span>
        </div>
        <div className="px-4 py-3 space-y-2">
          <p className="text-[11px] text-muted-foreground mb-3">
            CIS, NIST & SOC 2 controls — continuous monitoring
          </p>
          {compliance.map((c) => (
            <Tooltip key={c.id}>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-3 py-2 px-3 rounded-md bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <StatusIcon status={c.status} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{c.title}</p>
                    <p className="text-[10px] text-muted-foreground">{c.framework}</p>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                {c.recommendation && (
                  <p className="text-xs text-warning">{c.recommendation}</p>
                )}
                {!c.recommendation && c.status === "pass" && (
                  <p className="text-xs text-success">Control passed</p>
                )}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}
