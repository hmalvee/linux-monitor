import { ServiceStatus } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";

interface ServiceMonitorProps {
  services: ServiceStatus[];
}

export function ServiceMonitor({ services }: ServiceMonitorProps) {
  const sorted = [...services].sort((a, b) => {
    const order = { failed: 0, stopped: 1, inactive: 2, running: 3 };
    return order[a.status] - order[b.status];
  });

  return (
    <div className="rounded-md border border-border bg-card terminal-glow overflow-hidden">
      <div className="border-b border-border px-4 py-2">
        <h3 className="text-sm font-sans font-semibold text-foreground">Service Monitor</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-muted-foreground uppercase tracking-wider">
              <th className="text-left px-4 py-2 font-medium">Service</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
              <th className="text-left px-4 py-2 font-medium">PID</th>
              <th className="text-left px-4 py-2 font-medium">Uptime</th>
              <th className="text-left px-4 py-2 font-medium">CPU %</th>
              <th className="text-left px-4 py-2 font-medium">MEM (MB)</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(svc => (
              <tr key={svc.name} className="border-b border-border/30 hover:bg-secondary/50 transition-colors">
                <td className="px-4 py-2">
                  <div>
                    <span className="text-foreground font-medium">{svc.name}</span>
                    <span className="text-muted-foreground ml-2">— {svc.description}</span>
                  </div>
                </td>
                <td className="px-4 py-2"><StatusBadge status={svc.status} /></td>
                <td className="px-4 py-2 text-muted-foreground">{svc.pid || '—'}</td>
                <td className="px-4 py-2 text-muted-foreground">{svc.uptime || '—'}</td>
                <td className="px-4 py-2 text-muted-foreground">{svc.cpu || '—'}</td>
                <td className="px-4 py-2 text-muted-foreground">{svc.memory || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
