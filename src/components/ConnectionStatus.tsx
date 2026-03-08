import { Activity, Wifi, WifiOff } from "lucide-react";

interface ConnectionStatusProps {
  connected: boolean;
  source: "agent" | "simulation";
  hostname: string;
  error: string | null;
}

export function ConnectionStatus({ connected, source, hostname, error }: ConnectionStatusProps) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {connected ? (
        <>
          <Wifi className="w-3 h-3 text-success" />
          <span className="text-success">LIVE</span>
          <span className="text-muted-foreground">· {hostname}</span>
        </>
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            {source === "simulation" ? (
              <Activity className="w-3 h-3 text-warning pulse-dot" />
            ) : (
              <WifiOff className="w-3 h-3 text-destructive" />
            )}
            <span className="text-warning">SIM</span>
          </div>
          {error && <span className="text-muted-foreground hidden sm:inline">· {error}</span>}
        </>
      )}
    </div>
  );
}
