import { Container } from "lucide-react";

interface DockerContainer {
  name: string;
  status: string;
  image: string;
  running: boolean;
}

interface DockerData {
  available: boolean;
  containers: DockerContainer[];
  error?: string;
}

interface DockerPanelProps {
  docker: DockerData | null;
}

export function DockerPanel({ docker }: DockerPanelProps) {
  if (!docker) return null;

  if (!docker.available) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Container className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Docker</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">
          {docker.error ?? "Docker not installed or not running"}
        </div>
      </div>
    );
  }

  const containers = docker.containers;
  const runningCount = containers.filter((c) => c.running).length;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Container className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Docker containers</h3>
        </div>
        <span className="text-[10px] text-muted-foreground">
          {runningCount}/{containers.length} running
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-left px-4 py-2 font-medium">Container</th>
              <th className="text-left px-4 py-2 font-medium">Image</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {containers.map((c) => (
              <tr key={c.name} className="border-b border-border/50 hover:bg-secondary/30">
                <td className="px-4 py-2 font-mono">{c.name}</td>
                <td className="px-4 py-2 text-muted-foreground truncate max-w-[120px]">
                  {c.image || "—"}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      c.running ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {c.running ? "Running" : "Stopped"}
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
