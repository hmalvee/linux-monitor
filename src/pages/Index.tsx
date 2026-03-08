import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MetricCard } from "@/components/MetricCard";
import { LogViewer } from "@/components/LogViewer";
import { ActiveSshPanel, type SshSession } from "@/components/ActiveSshPanel";
import { SshSessionDetailDialog } from "@/components/SshSessionDetailDialog";
import { LastLoginsPanel } from "@/components/LastLoginsPanel";
import { ServiceMonitor } from "@/components/ServiceMonitor";
import { AlertPanel } from "@/components/AlertPanel";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { FirewallManager } from "@/components/FirewallManager";
import { DatabasePanel } from "@/components/DatabasePanel";
import { PM2Panel } from "@/components/PM2Panel";
import { MalwarePanel } from "@/components/MalwarePanel";
import { SystemInfoPanel } from "@/components/SystemInfoPanel";
import { NetworkInterfacesPanel } from "@/components/NetworkInterfacesPanel";
import { DockerPanel } from "@/components/DockerPanel";
import { RootProcessesPanel } from "@/components/RootProcessesPanel";
import { TopProcessesPanel } from "@/components/TopProcessesPanel";
import { ListeningPortsPanel } from "@/components/ListeningPortsPanel";
import { DiskUsagePanel } from "@/components/DiskUsagePanel";
import { ProcessDetailDialog } from "@/components/ProcessDetailDialog";
import { LogDetailDialog } from "@/components/LogDetailDialog";
import {
  SettingsPanel,
  getStoredAgentUrl,
  getStoredRefreshInterval,
  getStoredCredentials,
  saveCredentials,
  type Credentials,
} from "@/components/SettingsPanel";
import { useDashboardData } from "@/hooks/useDashboardData";
import { LogEntry } from "@/data/mockData";
import {
  Shield,
  LayoutDashboard,
  FileText,
  Server,
  Wrench,
  Cpu,
  Settings,
  Wifi,
  WifiOff,
  PanelLeftClose,
  PanelLeft,
  ChevronRight,
  Activity,
} from "lucide-react";

const AGENT_URL_KEY = "linux_monitor_agent_url";

type NavSection = "overview" | "logs" | "services" | "processes" | "tools" | "system";

const SECTION_PATHS: NavSection[] = ["overview", "logs", "services", "processes", "tools", "system"];

const Index = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pathSection = location.pathname.replace(/^\//, "") as NavSection;
  const sectionFromUrl = SECTION_PATHS.includes(pathSection) ? pathSection : "overview";

  const [time, setTime] = useState(new Date());
  const [agentUrl, setAgentUrl] = useState(getStoredAgentUrl);
  const [showSettings, setShowSettings] = useState(false);
  const [urlInput, setUrlInput] = useState(agentUrl);
  const [refreshInterval, setRefreshInterval] = useState(getStoredRefreshInterval);
  const [section, setSection] = useState<NavSection>(sectionFromUrl);
  const [credentials, setCredentials] = useState<Credentials>(getStoredCredentials);

  const handleCredentialsChange = (c: Credentials) => {
    setCredentials(c);
    saveCredentials(c);
  };

  // Sync section with URL
  useEffect(() => {
    setSection(sectionFromUrl);
  }, [sectionFromUrl]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [processDetailPid, setProcessDetailPid] = useState<number | null>(null);
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [selectedLogSource, setSelectedLogSource] = useState<string | null>(null);
  const [selectedSshSession, setSelectedSshSession] = useState<SshSession | null>(null);

  const {
    metrics,
    authLogs,
    sysLogs,
    firewallLogs,
    services,
    alerts,
    firewall,
    databases,
    pm2,
    malware,
    rootProcesses,
    topProcesses,
    listeningPorts,
    disks,
    uptime,
    networkInterfaces,
    docker,
    systemTemp,
    pendingUpdates,
    activeSshSessions,
    lastLogins,
    hostname,
    timestamp,
    source,
    agentConnected,
    lastError,
  } = useDashboardData(agentUrl, refreshInterval, credentials);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (showSettings) setUrlInput(agentUrl);
  }, [showSettings]);

  const saveAgentUrl = (url: string) => {
    const cleaned = url.trim().replace(/\/+$/, "");
    setAgentUrl(cleaned);
    localStorage.setItem(AGENT_URL_KEY, cleaned);
    setShowSettings(false);
  };

  const handleRefreshIntervalChange = (ms: number) => {
    setRefreshInterval(ms);
    localStorage.setItem("linux_monitor_refresh_interval", String(ms));
  };

  const navItems: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "logs", label: "Logs", icon: <FileText className="w-4 h-4" /> },
    { id: "services", label: "Services", icon: <Server className="w-4 h-4" /> },
    { id: "processes", label: "Processes", icon: <Activity className="w-4 h-4" /> },
    { id: "tools", label: "Tools", icon: <Wrench className="w-4 h-4" /> },
    { id: "system", label: "System", icon: <Cpu className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-52" : "w-14"
        } border-r border-border bg-card/95 flex flex-col shrink-0 transition-all duration-200`}
      >
        <div className="p-3 border-b border-border flex items-center justify-between">
          <div className={`flex items-center gap-2 ${!sidebarOpen && "justify-center w-full"}`}>
            <Shield className="w-5 h-5 text-primary shrink-0" />
            {sidebarOpen && (
              <span className="text-sm font-bold text-foreground truncate">
                Linux Monitor
              </span>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeft className="w-4 h-4" />
            )}
          </button>
        </div>
        <nav className="flex-1 p-2 space-y-0.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(`/${item.id}`)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                section === item.id
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {item.icon}
              {sidebarOpen && <span>{item.label}</span>}
              {sidebarOpen && section === item.id && (
                <ChevronRight className="w-3 h-3 ml-auto" />
              )}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-border">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors ${
              showSettings ? "bg-secondary/50 text-foreground" : ""
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="border-b border-border bg-card/80 px-4 py-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-foreground capitalize">
              {section === "overview" ? "Monitor" : section}
            </span>
            <span className="text-muted-foreground">·</span>
            <ConnectionStatus
              connected={agentConnected}
              source={source}
              hostname={hostname}
              error={lastError}
            />
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {time.toLocaleTimeString()}
          </span>
        </header>

        {/* Settings panel */}
        {showSettings && (
          <SettingsPanel
            urlInput={urlInput}
            setUrlInput={setUrlInput}
            onConnect={(url) => saveAgentUrl(url)}
            onClear={() => {
              setUrlInput("");
              setAgentUrl("");
              localStorage.removeItem(AGENT_URL_KEY);
            }}
            agentConnected={agentConnected}
            hostname={hostname}
            lastSync={
              agentConnected && timestamp
                ? new Date(timestamp).toLocaleTimeString()
                : undefined
            }
            refreshInterval={refreshInterval}
            onRefreshIntervalChange={handleRefreshIntervalChange}
            credentials={credentials}
            onCredentialsChange={handleCredentialsChange}
          />
        )}

        {/* Content area */}
        <main className="flex-1 overflow-auto p-4">
          {!agentConnected && (
            <div className="rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center mb-4">
              <WifiOff className="w-10 h-10 text-primary/50 mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground mb-1">Linux Monitor</p>
              <p className="text-sm text-muted-foreground mb-3">
                Connect your agent to see live data from your server
              </p>
              <button
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded px-3 py-1.5 text-sm hover:bg-primary/90"
              >
                <Wifi className="w-4 h-4" /> Connect
              </button>
            </div>
          )}

          {section === "overview" && (
            <div className="space-y-4 max-w-5xl">
              <h2 className="text-sm font-semibold text-foreground">
                Host overview
              </h2>
              {source === "simulation" && (
                <p className="text-xs text-muted-foreground">
                  Simulated data — connect agent for live metrics
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {metrics.map((m) => (
                  <MetricCard key={m.label} {...m} />
                ))}
                {agentConnected && uptime && (
                  <div className="rounded-lg border border-border bg-card p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Uptime</div>
                    <div className="text-sm font-semibold text-primary mt-1">{uptime}</div>
                  </div>
                )}
                {agentConnected && pendingUpdates != null && pendingUpdates > 0 && (
                  <div className="rounded-lg border border-border bg-card p-3">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Updates</div>
                    <div className="text-sm font-semibold text-warning mt-1">{pendingUpdates} pending</div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <AlertPanel alerts={alerts} />
                <ServiceMonitor services={services} />
              </div>
            </div>
          )}

          {section === "logs" && (
            <div className="space-y-4 max-w-5xl">
              <h2 className="text-sm font-semibold text-foreground">Logs</h2>
              {agentConnected && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <ActiveSshPanel
                    sessions={activeSshSessions ?? []}
                    onSessionClick={(s) => setSelectedSshSession(s)}
                  />
                  <LastLoginsPanel logins={lastLogins ?? []} />
                </div>
              )}
              <LogViewer
                logs={authLogs}
                title="Authentication"
                onLogClick={(log, source) => { setSelectedLog(log); setSelectedLogSource(source ?? null); }}
              />
              <LogViewer
                logs={sysLogs}
                title="System"
                onLogClick={(log, source) => { setSelectedLog(log); setSelectedLogSource(source ?? null); }}
              />
              <LogViewer
                logs={firewallLogs}
                title="Firewall"
                onLogClick={(log, source) => { setSelectedLog(log); setSelectedLogSource(source ?? null); }}
              />
            </div>
          )}

          {section === "services" && (
            <div className="space-y-4 max-w-5xl">
              <h2 className="text-sm font-semibold text-foreground">Services</h2>
              <ServiceMonitor services={services} />
            </div>
          )}

          {section === "processes" && (
            <div className="space-y-4 max-w-5xl">
              <h2 className="text-sm font-semibold text-foreground">Processes</h2>
              {agentConnected ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <RootProcessesPanel
                    data={rootProcesses}
                    onProcessClick={(pid) => setProcessDetailPid(pid)}
                  />
                  <TopProcessesPanel
                    data={topProcesses}
                    onProcessClick={(pid) => setProcessDetailPid(pid)}
                  />
                  <ListeningPortsPanel
                    data={listeningPorts}
                    onProcessClick={(pid) => setProcessDetailPid(pid)}
                  />
                  <DiskUsagePanel data={disks} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Connect your agent to see processes</p>
              )}
            </div>
          )}

          {section === "tools" && (
            <div className="space-y-4 max-w-6xl">
              <h2 className="text-sm font-semibold text-foreground">
                Tools
              </h2>
              <p className="text-xs text-muted-foreground">
                Firewall, databases, PM2, malware scanning
              </p>
              {agentConnected ? (
                <>
                  {/* Tools overview summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] text-muted-foreground uppercase">Firewall</p>
                      <p className="text-sm font-mono font-medium">
                        {firewall?.ufw_available
                          ? `${firewall.blocked?.length ?? 0} blocked`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] text-muted-foreground uppercase">Databases</p>
                      <p className="text-sm font-mono font-medium">
                        {databases?.filter((d) => d.available).length ?? 0} available
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] text-muted-foreground uppercase">PM2</p>
                      <p className="text-sm font-mono font-medium">
                        {pm2?.available ? `${pm2.processes?.length ?? 0} processes` : "—"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card px-3 py-2">
                      <p className="text-[10px] text-muted-foreground uppercase">Malware</p>
                      <p className="text-sm font-mono font-medium">
                        {malware?.overall === "ok" ? "Active" : malware?.overall ?? "—"}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <FirewallManager firewall={firewall} agentUrl={agentUrl} />
                    <DatabasePanel databases={databases} />
                    <PM2Panel pm2={pm2} onProcessClick={(pid) => setProcessDetailPid(pid)} />
                    <MalwarePanel malware={malware} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Connect your agent to use tools
                </p>
              )}
            </div>
          )}

          {section === "system" && (
            <div className="space-y-4 max-w-6xl">
              <h2 className="text-sm font-semibold text-foreground">System</h2>
              <p className="text-xs text-muted-foreground">
                Uptime, network interfaces, Docker, temperature, package updates
              </p>
              {agentConnected ? (
                <div className="space-y-4">
                  <SystemInfoPanel
                    uptime={uptime ?? null}
                    systemTemp={systemTemp ?? null}
                    pendingUpdates={pendingUpdates ?? null}
                  />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <NetworkInterfacesPanel data={networkInterfaces} />
                    <DockerPanel docker={docker} />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Connect your agent to see system data
                </p>
              )}
            </div>
          )}
        </main>

        <ProcessDetailDialog
          open={!!processDetailPid}
          onOpenChange={(open) => !open && setProcessDetailPid(null)}
          pid={processDetailPid}
          agentUrl={agentUrl}
        />

        <LogDetailDialog
          open={!!selectedLog}
          onOpenChange={(open) => { if (!open) { setSelectedLog(null); setSelectedLogSource(null); } }}
          log={selectedLog}
          logSource={selectedLogSource ?? undefined}
        />

        <SshSessionDetailDialog
          open={!!selectedSshSession}
          onOpenChange={(open) => !open && setSelectedSshSession(null)}
          session={selectedSshSession}
        />

        <footer className="text-center text-[10px] text-muted-foreground py-2 border-t border-border shrink-0">
          {hostname} · {time.toLocaleDateString()}
        </footer>
      </div>
    </div>
  );
};

export default Index;
