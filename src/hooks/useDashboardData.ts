import { useState, useEffect, useCallback, useRef } from "react";
import { SystemMetric, LogEntry, ServiceStatus, SecurityAlert } from "@/data/mockData";
import {
  systemMetrics as mockMetrics,
  authLogs as mockAuth,
  sysLogs as mockSys,
  firewallLogs as mockFirewall,
  services as mockServices,
  securityAlerts as mockAlerts,
} from "@/data/mockData";

interface FirewallData {
  ufw_available?: boolean;
  blocked?: Array<{ ip: string; rule: string; rule_num?: string; type: string }>;
  allowed?: Array<{ ip: string; rule: string; rule_num?: string; type: string }>;
}

interface DbInfo {
  type: string;
  available: boolean;
  databases: string[];
  error?: string;
}

interface PM2Process {
  name: string;
  status: string;
  pid?: number;
  uptime?: string;
  memory?: number;
  cpu?: number;
  restarts?: number;
}

interface PM2Data {
  available: boolean;
  processes: PM2Process[];
  error?: string;
}

interface MalwareData {
  clamav?: { available?: boolean; version?: string; engine?: string; last_log?: string };
  rkhunter?: { available?: boolean; last_check?: string };
  overall?: string;
}

interface ComplianceCheck {
  id: string;
  framework: string;
  title: string;
  status: "pass" | "fail" | "warn";
  recommendation?: string;
}

interface EfficiencyHint {
  type: string;
  severity: "info" | "warn";
  title: string;
  description: string;
}

interface RootProc {
  pid?: number;
  name?: string;
  user?: string;
  cpu?: number;
  memory_mb?: number;
}

interface RootProcessesData {
  root_count?: number;
  processes?: RootProc[];
}

interface TopProc {
  pid?: number;
  name?: string;
  user?: string;
  memory_mb?: number;
  is_root?: boolean;
}

interface TopProcessesData {
  processes?: TopProc[];
}

interface ListeningPort {
  port?: number;
  ip?: string;
  pid?: number;
  process?: string;
  user?: string;
  is_root?: boolean;
}

interface DiskInfo {
  device?: string;
  mount?: string;
  total_gb?: number;
  used_gb?: number;
  percent?: number;
  fstype?: string;
}

interface NetworkInterface {
  name: string;
  ips: string[];
  is_up: boolean;
  bytes_sent_mb?: number;
  bytes_recv_mb?: number;
}

interface DockerContainer {
  name: string;
  status: string;
  image: string;
  running: boolean;
}

interface DashboardData {
  metrics: SystemMetric[];
  authLogs: LogEntry[];
  sysLogs: LogEntry[];
  firewallLogs: LogEntry[];
  services: ServiceStatus[];
  alerts: SecurityAlert[];
  firewall: FirewallData | null;
  databases: DbInfo[] | null;
  pm2: PM2Data | null;
  malware: MalwareData | null;
  compliance: ComplianceCheck[] | null;
  efficiency: EfficiencyHint[] | null;
  rootProcesses: RootProcessesData | null;
  topProcesses: TopProcessesData | null;
  listeningPorts: { ports?: ListeningPort[] } | null;
  disks: { disks?: DiskInfo[] } | null;
  uptime: string | null;
  networkInterfaces: { interfaces?: NetworkInterface[] } | null;
  docker: { available: boolean; containers: DockerContainer[]; error?: string } | null;
  systemTemp: number | null;
  pendingUpdates: number | null;
  activeSshSessions: Array<{
    user: string;
    tty: string;
    login_time: string;
    idle: string;
    what: string;
    ip: string;
    hostname?: string;
  }>;
  lastLogins: Array<{
    user: string;
    tty: string;
    ip: string;
    hostname?: string;
    date: string;
  }>;
  hostname: string;
  timestamp: string;
  source: "agent" | "simulation";
}

// Simulate realistic fluctuation
function jitter(value: number, range: number, min = 0, max = Infinity): number {
  const delta = (Math.random() - 0.5) * 2 * range;
  return Math.min(max, Math.max(min, +(value + delta).toFixed(1)));
}

function simulateMetrics(prev: SystemMetric[]): SystemMetric[] {
  return prev.map((m) => {
    switch (m.label) {
      case "CPU Usage": return { ...m, value: jitter(m.value, 5, 1, 98) };
      case "Memory": return { ...m, value: jitter(m.value, 0.3, 0.5, m.max - 0.5) };
      case "Disk I/O": return { ...m, value: jitter(m.value, 4, 0, 100) };
      case "Network": return { ...m, value: jitter(m.value, 2, 0.1, 50) };
      case "Swap": return { ...m, value: jitter(m.value, 0.1, 0, m.max) };
      case "Load Avg": return { ...m, value: jitter(m.value, 0.15, 0.1, m.max) };
      default: return m;
    }
  });
}

const randomIPs = [
  "203.0.113.42", "198.51.100.23", "185.220.101.1", "45.33.32.156",
  "10.0.0.55", "192.168.1.105", "172.16.0.99", "93.184.216.34",
];

const simLogTemplates: Array<{ level: LogEntry["level"]; source: string; message: string }> = [
  { level: "info", source: "sshd", message: "Accepted publickey for admin from {ip} port 22" },
  { level: "warning", source: "sshd", message: "Failed password for root from {ip} port 22" },
  { level: "error", source: "fail2ban", message: "Ban {ip} — Found 5 failures in last 600s" },
  { level: "info", source: "cron", message: "CMD (/usr/local/bin/backup.sh)" },
  { level: "warning", source: "ufw", message: "[UFW BLOCK] IN=eth0 SRC={ip} DST=10.0.0.5 PROTO=TCP DPT=443" },
  { level: "info", source: "systemd", message: "Started Daily apt download activities." },
  { level: "error", source: "kernel", message: "EXT4-fs warning: mounting unchecked fs, running e2fsck recommended" },
  { level: "info", source: "systemd-logind", message: "New session 312 of user admin." },
];

function generateSimLog(): LogEntry {
  const template = simLogTemplates[Math.floor(Math.random() * simLogTemplates.length)];
  const ip = randomIPs[Math.floor(Math.random() * randomIPs.length)];
  return {
    id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString().replace("T", " ").slice(0, 19),
    level: template.level,
    source: template.source,
    message: template.message.replace("{ip}", ip),
  };
}

interface Credentials {
  sudoUser?: string;
  sudoPassword?: string;
  mysqlPassword?: string;
  pgPassword?: string;
  pm2Users?: string;
}

export function useDashboardData(agentUrl: string, refreshInterval = 3000, credentials: Credentials = {}) {
  const [data, setData] = useState<DashboardData>({
    metrics: mockMetrics,
    authLogs: mockAuth,
    sysLogs: mockSys,
    firewallLogs: mockFirewall,
    services: mockServices,
    alerts: mockAlerts,
    firewall: null,
    databases: null,
    pm2: null,
    malware: null,
    compliance: null,
    efficiency: null,
    rootProcesses: null,
    topProcesses: null,
    listeningPorts: null,
    disks: null,
    uptime: null,
    networkInterfaces: null,
    docker: null,
    systemTemp: null,
    pendingUpdates: null,
    activeSshSessions: [],
    lastLogins: [],
    hostname: "localhost (simulation)",
    timestamp: new Date().toISOString(),
    source: "simulation",
  });

  const [agentConnected, setAgentConnected] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const metricsRef = useRef(data.metrics);
  metricsRef.current = data.metrics;

  const fetchFromAgent = useCallback(async () => {
    if (!agentUrl) return false;
    const hasCreds = credentials && (
      (credentials.sudoPassword && credentials.sudoPassword.length > 0) ||
      (credentials.mysqlPassword && credentials.mysqlPassword.length > 0) ||
      (credentials.pgPassword && credentials.pgPassword.length > 0) ||
      (credentials.pm2Users && credentials.pm2Users.length > 0)
    );
    try {
      const opts: RequestInit = { signal: AbortSignal.timeout(8000) };
      if (hasCreds) {
        opts.method = "POST";
        opts.headers = { "Content-Type": "application/json" };
        opts.body = JSON.stringify({ credentials });
      }
      const res = await fetch(`${agentUrl}/api/all`, opts);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData({
        metrics: json.metrics || mockMetrics,
        authLogs: json.authLogs || [],
        sysLogs: json.sysLogs || [],
        firewallLogs: json.firewallLogs || [],
        services: json.services || [],
        alerts: json.alerts || [],
        firewall: json.firewall || null,
        databases: json.databases || null,
        pm2: json.pm2 || null,
        malware: json.malware || null,
        compliance: json.compliance?.checks || null,
        efficiency: json.efficiency?.hints || null,
        rootProcesses: json.rootProcesses || null,
        topProcesses: json.topProcesses || null,
        listeningPorts: json.listeningPorts || null,
        disks: json.disks || null,
        uptime: json.uptime ?? null,
        networkInterfaces: json.networkInterfaces || null,
        docker: json.docker || null,
        systemTemp: json.systemTemp ?? null,
        pendingUpdates: json.pendingUpdates ?? null,
        activeSshSessions: json.activeSshSessions || [],
        lastLogins: json.lastLogins || [],
        hostname: json.hostname || "unknown",
        timestamp: json.timestamp || new Date().toISOString(),
        source: "agent",
      });
      setAgentConnected(true);
      setLastError(null);
      return true;
    } catch (err) {
      setAgentConnected(false);
      setLastError(err instanceof Error ? err.message : "Connection failed");
      return false;
    }
  }, [agentUrl, credentials]);

  // Simulation fallback
  const runSimulation = useCallback(() => {
    setData((prev) => {
      const newMetrics = simulateMetrics(prev.metrics);
      // Occasionally add a new log
      const addLog = Math.random() > 0.6;
      const newAuthLogs = addLog
        ? [generateSimLog(), ...prev.authLogs.slice(0, 49)]
        : prev.authLogs;

      return {
        ...prev,
        metrics: newMetrics,
        authLogs: newAuthLogs,
        timestamp: new Date().toISOString(),
        source: "simulation",
      };
    });
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    const tick = async () => {
      const success = await fetchFromAgent();
      if (!success) {
        runSimulation();
      }
    };

    tick(); // Initial
    timer = setInterval(tick, refreshInterval);
    return () => clearInterval(timer);
  }, [fetchFromAgent, runSimulation, refreshInterval]);

  return { ...data, agentConnected, lastError };
}
