import { Network } from "lucide-react";

interface NetworkInterface {
  name: string;
  ips: string[];
  is_up: boolean;
  bytes_sent_mb?: number;
  bytes_recv_mb?: number;
}

interface NetworkInterfacesPanelProps {
  data: { interfaces?: NetworkInterface[] } | null;
}

export function NetworkInterfacesPanel({ data }: NetworkInterfacesPanelProps) {
  const interfaces = data?.interfaces ?? [];
  if (interfaces.length === 0) return null;

  const upCount = interfaces.filter((i) => i.is_up).length;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Network interfaces</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">{upCount} up</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-left px-4 py-2 font-medium">Interface</th>
              <th className="text-left px-4 py-2 font-medium">IPs</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
              <th className="text-right px-4 py-2 font-medium">Sent</th>
              <th className="text-right px-4 py-2 font-medium">Recv</th>
            </tr>
          </thead>
          <tbody>
            {interfaces.map((iface) => (
              <tr key={iface.name} className="border-b border-border/50 hover:bg-secondary/30">
                <td className="px-4 py-2 font-mono">{iface.name}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {iface.ips.length > 0 ? iface.ips.join(", ") : "—"}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      iface.is_up ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {iface.is_up ? "Up" : "Down"}
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-mono">{iface.bytes_sent_mb ?? 0} MB</td>
                <td className="px-4 py-2 text-right font-mono">{iface.bytes_recv_mb ?? 0} MB</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
