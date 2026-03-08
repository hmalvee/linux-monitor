import { useState } from "react";
import { Wifi, Trash2, Zap, Save, CheckCircle2, XCircle, Lock } from "lucide-react";

const AGENT_URL_KEY = "linux_monitor_agent_url";
const REFRESH_INTERVAL_KEY = "linux_monitor_refresh_interval";
const SAVED_URLS_KEY = "linux_monitor_saved_urls";
const CREDENTIALS_KEY = "linux_monitor_credentials";

export interface Credentials {
  sudoUser?: string;
  sudoPassword?: string;
  mysqlPassword?: string;
  pgPassword?: string;
  pm2Users?: string;
}

export function getStoredAgentUrl(): string {
  return localStorage.getItem(AGENT_URL_KEY) || "";
}

export function getStoredRefreshInterval(): number {
  const v = localStorage.getItem(REFRESH_INTERVAL_KEY);
  const n = parseInt(v || "5000", 10);
  return [3000, 5000, 10000, 15000].includes(n) ? n : 5000;
}

export function getSavedUrls(): string[] {
  try {
    const s = localStorage.getItem(SAVED_URLS_KEY);
    return s ? JSON.parse(s) : [];
  } catch {
    return [];
  }
}

function saveUrls(urls: string[]) {
  localStorage.setItem(SAVED_URLS_KEY, JSON.stringify(urls.slice(0, 10)));
}

export function getStoredCredentials(): Credentials {
  try {
    const s = localStorage.getItem(CREDENTIALS_KEY);
    if (!s) return {};
    return JSON.parse(s);
  } catch {
    return {};
  }
}

export function saveCredentials(c: Credentials) {
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(c));
}

interface SettingsPanelProps {
  urlInput: string;
  setUrlInput: (v: string) => void;
  onConnect: (url: string) => void;
  onClear: () => void;
  agentConnected: boolean;
  hostname: string;
  lastSync?: string;
  refreshInterval: number;
  onRefreshIntervalChange: (ms: number) => void;
  credentials: Credentials;
  onCredentialsChange: (c: Credentials) => void;
}

const REFRESH_OPTIONS = [
  { value: 3000, label: "3 sec" },
  { value: 5000, label: "5 sec" },
  { value: 10000, label: "10 sec" },
  { value: 15000, label: "15 sec" },
];

const QUICK_PRESETS = [
  { label: "localhost", url: "http://localhost:5000" },
  { label: "127.0.0.1", url: "http://127.0.0.1:5000" },
];

export function SettingsPanel({
  urlInput,
  setUrlInput,
  onConnect,
  onClear,
  agentConnected,
  hostname,
  lastSync,
  refreshInterval,
  onRefreshIntervalChange,
  credentials,
  onCredentialsChange,
}: SettingsPanelProps) {
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string; latency?: number } | null>(null);
  const [savedUrls, setSavedUrls] = useState<string[]>(getSavedUrls);
  const [showCreds, setShowCreds] = useState(false);

  const testConnection = async () => {
    const url = urlInput.trim().replace(/\/+$/, "");
    if (!url) {
      setTestResult({ ok: false, msg: "Enter URL first" });
      return;
    }
    setTestResult(null);
    const start = performance.now();
    try {
      const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(5000) });
      const latency = Math.round(performance.now() - start);
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        setTestResult({ ok: true, msg: "OK", latency });
      } else {
        setTestResult({ ok: false, msg: `HTTP ${res.status}`, latency });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: e instanceof Error ? e.message : "Failed", latency: Math.round(performance.now() - start) });
    }
  };

  const addToSaved = () => {
    const url = urlInput.trim().replace(/\/+$/, "");
    if (!url || savedUrls.includes(url)) return;
    const next = [url, ...savedUrls.filter((u) => u !== url)].slice(0, 10);
    setSavedUrls(next);
    saveUrls(next);
  };

  const removeSaved = (url: string) => {
    const next = savedUrls.filter((u) => u !== url);
    setSavedUrls(next);
    saveUrls(next);
  };

  return (
    <div className="border-b border-border bg-secondary/30 px-4 py-4 shrink-0 space-y-4">
      {/* Agent connection */}
      <section>
        <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <Wifi className="w-4 h-4 text-primary" />
          Linux Monitor — Agent connection
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://localhost:5000"
            className="flex-1 min-w-[200px] bg-background border border-border rounded px-3 py-2 text-sm font-mono"
          />
          <button
            onClick={() => onConnect(urlInput.trim().replace(/\/+$/, ""))}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm font-medium hover:bg-primary/90 flex items-center gap-1.5"
          >
            Connect
          </button>
          <button
            onClick={testConnection}
            className="border border-border rounded px-3 py-2 text-sm hover:bg-secondary transition-colors flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" /> Test
          </button>
          <button
            onClick={addToSaved}
            className="border border-border rounded px-3 py-2 text-sm hover:bg-secondary transition-colors flex items-center gap-1.5"
            title="Save to quick-connect"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-destructive transition-colors px-2"
          >
            Clear
          </button>
        </div>
        {testResult && (
          <div className={`flex items-center gap-2 mt-2 text-xs ${testResult.ok ? "text-success" : "text-destructive"}`}>
            {testResult.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
            {testResult.msg}
            {testResult.latency != null && <span className="text-muted-foreground">({testResult.latency} ms)</span>}
          </div>
        )}
        <div className="flex flex-wrap gap-2 mt-2">
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setUrlInput(p.url)}
              className="text-[10px] bg-secondary border border-border rounded px-2 py-1 hover:bg-secondary/80 font-mono"
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* Quick connect from saved */}
      {savedUrls.length > 0 && (
        <section>
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Saved connections
          </h3>
          <div className="flex flex-wrap gap-2">
            {savedUrls.map((url) => (
              <span
                key={url}
                className="inline-flex items-center gap-1.5 text-xs font-mono bg-secondary/80 border border-border rounded px-2 py-1"
              >
                <button
                  onClick={() => { setUrlInput(url); onConnect(url); }}
                  className="hover:text-primary truncate max-w-[180px]"
                  title={url}
                >
                  {url}
                </button>
                <button onClick={() => removeSaved(url)} className="text-muted-foreground hover:text-destructive p-0.5">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Privileged access (root / sudo for UFW, PM2; DB passwords for MySQL/PostgreSQL) */}
      <section>
        <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <Lock className="w-4 h-4 text-muted-foreground" />
          Privileged access
          <button
            type="button"
            onClick={() => setShowCreds(!showCreds)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {showCreds ? "Hide" : "Show"}
          </button>
        </h3>
        <p className="text-[10px] text-muted-foreground mb-2">
          Optional. For UFW, PM2 (root), MySQL/MariaDB, PostgreSQL. Use HTTPS in production. Stored in browser.
        </p>
        {showCreds && (
          <div className="space-y-2 text-xs">
            <div>
              <label className="block text-[10px] text-muted-foreground mb-0.5">Sudo user</label>
              <input
                type="text"
                value={credentials.sudoUser ?? ""}
                onChange={(e) => onCredentialsChange({ ...credentials, sudoUser: e.target.value || undefined })}
                placeholder="root"
                className="w-full max-w-[180px] bg-background border border-border rounded px-2 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground mb-0.5">Sudo password</label>
              <input
                type="password"
                value={credentials.sudoPassword ?? ""}
                onChange={(e) => onCredentialsChange({ ...credentials, sudoPassword: e.target.value || undefined })}
                placeholder="For UFW, PM2 (root)"
                className="w-full max-w-[200px] bg-background border border-border rounded px-2 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground mb-0.5">MySQL/MariaDB password</label>
              <input
                type="password"
                value={credentials.mysqlPassword ?? ""}
                onChange={(e) => onCredentialsChange({ ...credentials, mysqlPassword: e.target.value || undefined })}
                placeholder="Root DB password"
                className="w-full max-w-[200px] bg-background border border-border rounded px-2 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground mb-0.5">PM2 users (comma-separated)</label>
              <input
                type="text"
                value={credentials.pm2Users ?? ""}
                onChange={(e) => onCredentialsChange({ ...credentials, pm2Users: e.target.value || undefined })}
                placeholder="root,www-data,deploy"
                className="w-full max-w-[200px] bg-background border border-border rounded px-2 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-muted-foreground mb-0.5">PostgreSQL password</label>
              <input
                type="password"
                value={credentials.pgPassword ?? ""}
                onChange={(e) => onCredentialsChange({ ...credentials, pgPassword: e.target.value || undefined })}
                placeholder="postgres user password"
                className="w-full max-w-[200px] bg-background border border-border rounded px-2 py-1.5 font-mono"
              />
            </div>
          </div>
        )}
      </section>

      {/* Refresh interval */}
      <section>
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
          Data refresh interval
        </h3>
        <div className="flex gap-2">
          {REFRESH_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onRefreshIntervalChange(opt.value)}
              className={`px-3 py-1.5 text-xs rounded transition-colors ${
                refreshInterval === opt.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary border border-border hover:bg-secondary/80"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Connection status when connected */}
      {agentConnected && (
        <section className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t border-border">
          <span>Linux Monitor · Connected to <span className="text-foreground font-mono">{hostname}</span></span>
          {lastSync && <span>Last sync: {lastSync}</span>}
        </section>
      )}

      {/* Agent run command */}
      <section className="text-xs text-muted-foreground pt-2 border-t border-border">
        <p className="font-medium text-foreground mb-1">Run agent on server:</p>
        <code className="bg-secondary rounded px-2 py-1 block font-mono text-[11px]">
          .venv/bin/python3 agent/linux_monitor_agent.py --port 5000
        </code>
      </section>
    </div>
  );
}
