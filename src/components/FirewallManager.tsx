import { useState } from "react";
import { Shield, Ban, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FirewallRule {
  ip: string;
  rule: string;
  rule_num?: string;
  type: "deny" | "allow";
}

interface FirewallData {
  ufw_available: boolean;
  blocked: FirewallRule[];
  allowed: FirewallRule[];
}

interface FirewallManagerProps {
  firewall: FirewallData | null;
  agentUrl: string;
  onUpdate?: () => void;
}

export function FirewallManager({ firewall, agentUrl, onUpdate }: FirewallManagerProps) {
  const [ipInput, setIpInput] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const call = async (path: string, body: { ip?: string; rule_num?: string }) => {
    setLoading(path);
    setMessage(null);
    try {
      const res = await fetch(`${agentUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (json.success) {
        setMessage({ ok: true, text: json.message || "Done" });
        setIpInput("");
        onUpdate?.();
      } else {
        setMessage({ ok: false, text: json.error || `HTTP ${res.status}` });
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Failed" });
    } finally {
      setLoading(null);
    }
  };

  const block = () => ipInput && call("/api/firewall/block", { ip: ipInput });
  const allow = () => ipInput && call("/api/firewall/allow", { ip: ipInput });
  const unblock = (ip: string) => call("/api/firewall/unblock", { ip });

  if (!firewall) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Firewall (UFW)</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">No data — connect agent to view</div>
      </div>
    );
  }
  if (!firewall.ufw_available) {
    return (
      <div className="rounded-md border border-border bg-card terminal-glow overflow-hidden">
        <div className="border-b border-border px-4 py-2 flex items-center gap-2">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-sans font-semibold text-foreground">Firewall (UFW)</h3>
        </div>
        <div className="px-4 py-3 text-xs text-muted-foreground">
          UFW not available. Install with: <code>apt install ufw</code>
        </div>
      </div>
    );
  }

  const blockedCount = firewall.blocked.length;
  const allowedCount = firewall.allowed.length;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Firewall (UFW)</h3>
        </div>
        <div className="flex gap-2 text-[10px]">
          <span className="text-destructive bg-destructive/10 px-2 py-0.5 rounded">{blockedCount} blocked</span>
          <span className="text-success bg-success/10 px-2 py-0.5 rounded">{allowedCount} allowed</span>
        </div>
      </div>
      <div className="px-4 py-2 text-[10px] text-muted-foreground bg-secondary/30 border-b border-border">
        Block/allow IPs via UFW. Requires root or sudo on the server.
      </div>
      <div className="px-4 py-3 space-y-3">
        <div className="flex items-center gap-2">
          <Input
            placeholder="IP or CIDR (e.g. 192.168.1.100)"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && block()}
            className="font-mono text-xs h-8 flex-1"
          />
          <Button size="sm" variant="destructive" onClick={block} disabled={!ipInput || !!loading}>
            <Ban className="w-3.5 h-3.5" /> Block
          </Button>
          <Button size="sm" variant="secondary" onClick={allow} disabled={!ipInput || !!loading}>
            <ShieldCheck className="w-3.5 h-3.5" /> Allow
          </Button>
        </div>
        {message && (
          <p className={message.ok ? "text-xs text-success" : "text-xs text-destructive"}>
            {message.text}
          </p>
        )}
        {firewall.blocked.length > 0 && (
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Blocked IPs</p>
            <div className="flex flex-wrap gap-2">
              {firewall.blocked.map((r) => (
                <span
                  key={`${r.ip}-${r.rule_num || ""}`}
                  className="inline-flex items-center gap-1.5 bg-destructive/10 text-destructive border border-destructive/30 rounded px-2 py-1 text-xs font-mono"
                >
                  {r.ip}
                  <button
                    onClick={() => unblock(r.ip)}
                    disabled={!!loading}
                    className="hover:bg-destructive/20 rounded p-0.5"
                    title="Unblock"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
        {firewall.allowed.length > 0 && (
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Allowed IPs</p>
            <div className="flex flex-wrap gap-2">
              {firewall.allowed.map((r) => (
                <span
                  key={`${r.ip}-${r.rule_num || ""}`}
                  className="inline-flex items-center gap-1.5 bg-success/10 text-success border border-success/30 rounded px-2 py-1 text-xs font-mono"
                >
                  {r.ip}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
