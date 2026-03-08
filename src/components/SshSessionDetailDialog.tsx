import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MapPin, Globe, Terminal } from "lucide-react";

interface SshSession {
  user: string;
  tty: string;
  login_time: string;
  idle: string;
  what: string;
  ip: string;
  hostname?: string;
}

interface GeoData {
  country?: string;
  regionName?: string;
  city?: string;
  isp?: string;
  org?: string;
  timezone?: string;
  lat?: number;
  lon?: number;
  error?: string;
}

interface SshSessionDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: SshSession | null;
}

function isPrivateIp(ip: string): boolean {
  if (!ip || ip === "-") return true;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("172.16.") || ip.startsWith("172.17.") || ip.startsWith("172.18.") || ip.startsWith("172.19.") ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("192.168.")) return true;
  if (ip === "127.0.0.1" || ip === "::1") return true;
  return false;
}

export function SshSessionDetailDialog({
  open,
  onOpenChange,
  session,
}: SshSessionDetailDialogProps) {
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !session?.ip || session.ip === "-" || isPrivateIp(session.ip)) {
      setGeo(null);
      return;
    }
    setLoading(true);
    setGeo(null);
    const controller = new AbortController();
    fetch(`https://ip-api.com/json/${session.ip}?fields=status,country,regionName,city,isp,org,timezone,lat,lon`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") {
          setGeo({
            country: data.country,
            regionName: data.regionName,
            city: data.city,
            isp: data.isp,
            org: data.org,
            timezone: data.timezone,
            lat: data.lat,
            lon: data.lon,
          });
        } else {
          setGeo({ error: data.message || "Lookup failed" });
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setGeo({ error: "Failed to fetch location" });
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [open, session?.ip]);

  if (!session) return null;

  const privateIp = isPrivateIp(session.ip);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            SSH Session Details
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Session details */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
              Session
            </p>
            <dl className="space-y-1.5 text-xs">
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">User</dt>
                <dd className="font-mono">{session.user}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">TTY</dt>
                <dd className="font-mono">{session.tty}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">Login</dt>
                <dd>{session.login_time}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">Idle</dt>
                <dd>{session.idle}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">What</dt>
                <dd className="break-all">{session.what}</dd>
              </div>
            </dl>
          </div>

          {/* IP lookup (hostname) */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> IP Lookup
            </p>
            <dl className="space-y-1.5 text-xs">
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">IP</dt>
                <dd className="font-mono">{session.ip}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground w-20 shrink-0">Hostname</dt>
                <dd className="font-mono text-muted-foreground">{session.hostname || "—"}</dd>
              </div>
            </dl>
          </div>

          {/* IP location (geolocation) */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> IP Location
            </p>
            {privateIp ? (
              <p className="text-xs text-muted-foreground">Private IP — no geolocation available</p>
            ) : loading ? (
              <p className="text-xs text-muted-foreground">Loading…</p>
            ) : geo?.error ? (
              <p className="text-xs text-muted-foreground">{geo.error}</p>
            ) : geo ? (
              <dl className="space-y-1.5 text-xs">
                {(geo.city || geo.regionName || geo.country) && (
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground w-20 shrink-0">Location</dt>
                    <dd>{[geo.city, geo.regionName, geo.country].filter(Boolean).join(", ")}</dd>
                  </div>
                )}
                {geo.isp && (
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground w-20 shrink-0">ISP</dt>
                    <dd>{geo.isp}</dd>
                  </div>
                )}
                {geo.org && geo.org !== geo.isp && (
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground w-20 shrink-0">Org</dt>
                    <dd>{geo.org}</dd>
                  </div>
                )}
                {geo.timezone && (
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground w-20 shrink-0">Timezone</dt>
                    <dd>{geo.timezone}</dd>
                  </div>
                )}
                {geo.lat != null && geo.lon != null && (
                  <div className="flex gap-2">
                    <dt className="text-muted-foreground w-20 shrink-0">Coords</dt>
                    <dd className="font-mono">
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${geo.lat}&mlon=${geo.lon}&zoom=10`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {geo.lat.toFixed(4)}, {geo.lon.toFixed(4)}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-xs text-muted-foreground">No location data</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
