import { Database } from "lucide-react";

interface DbInfo {
  type: string;
  available: boolean;
  databases: string[];
  error?: string;
}

interface DatabasePanelProps {
  databases: DbInfo[] | null;
}

export function DatabasePanel({ databases }: DatabasePanelProps) {
  if (!databases || databases.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Database className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Databases</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">No data</div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center gap-2">
        <Database className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Databases</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-left px-4 py-2 font-medium">Database</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {databases.map((db) => (
              <tr key={db.type} className="border-b border-border/50">
                <td className="px-4 py-2 font-mono">{db.type}</td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      db.available ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {db.available ? "Running" : "Not available"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
