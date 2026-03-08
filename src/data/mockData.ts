// Simulated Linux security monitoring data

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  source: string;
  message: string;
  details?: string;
}

export interface ServiceStatus {
  name: string;
  status: 'running' | 'stopped' | 'failed' | 'inactive';
  pid?: number;
  uptime?: string;
  cpu: number;
  memory: number;
  description: string;
}

export interface SystemMetric {
  label: string;
  value: number;
  max: number;
  unit: string;
}

export interface SecurityAlert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  timestamp: string;
  resolved: boolean;
}

export const systemMetrics: SystemMetric[] = [
  { label: 'CPU Usage', value: 23, max: 100, unit: '%' },
  { label: 'Memory', value: 4.2, max: 16, unit: 'GB' },
  { label: 'Disk I/O', value: 12, max: 100, unit: 'MB/s' },
  { label: 'Network', value: 3.7, max: 1000, unit: 'Mbps' },
  { label: 'Swap', value: 0.3, max: 8, unit: 'GB' },
  { label: 'Load Avg', value: 1.24, max: 8, unit: '' },
];

export const authLogs: LogEntry[] = [
  { id: 'a1', timestamp: '2026-03-08 14:23:01', level: 'warning', source: 'sshd', message: 'Failed password for root from 192.168.1.105 port 22', details: 'PAM: Authentication failure' },
  { id: 'a2', timestamp: '2026-03-08 14:22:58', level: 'error', source: 'sshd', message: 'Failed password for invalid user admin from 10.0.0.55 port 22', details: 'Brute force attempt detected — 15 failures in 60s' },
  { id: 'a3', timestamp: '2026-03-08 14:20:12', level: 'info', source: 'sshd', message: 'Accepted publickey for devops from 192.168.1.10 port 22', details: 'RSA SHA256:abc123...' },
  { id: 'a4', timestamp: '2026-03-08 14:18:45', level: 'critical', source: 'sudo', message: 'user john : command not allowed ; TTY=pts/0 ; PWD=/root ; COMMAND=/bin/rm -rf /', details: 'Unauthorized privilege escalation attempt' },
  { id: 'a5', timestamp: '2026-03-08 14:15:30', level: 'info', source: 'login', message: 'Session opened for user admin by (uid=0)', },
  { id: 'a6', timestamp: '2026-03-08 14:10:22', level: 'warning', source: 'sshd', message: 'Connection closed by authenticating user root 203.0.113.42 port 44312', },
  { id: 'a7', timestamp: '2026-03-08 14:05:11', level: 'error', source: 'pam_unix', message: 'check pass; user unknown', details: 'Authentication token manipulation error' },
  { id: 'a8', timestamp: '2026-03-08 14:01:00', level: 'info', source: 'systemd-logind', message: 'New session 247 of user admin.', },
];

export const sysLogs: LogEntry[] = [
  { id: 's1', timestamp: '2026-03-08 14:25:00', level: 'warning', source: 'kernel', message: 'Out of memory: Killed process 3421 (java) total-vm:4096000kB', details: 'OOM killer invoked' },
  { id: 's2', timestamp: '2026-03-08 14:24:30', level: 'info', source: 'systemd', message: 'Started Daily apt download activities.', },
  { id: 's3', timestamp: '2026-03-08 14:20:00', level: 'error', source: 'kernel', message: 'EXT4-fs error (device sda1): ext4_lookup:1690: inode #131074: comm ls: deleted inode referenced', details: 'Filesystem corruption detected' },
  { id: 's4', timestamp: '2026-03-08 14:18:00', level: 'critical', source: 'kernel', message: 'BUG: unable to handle kernel NULL pointer dereference at 0000000000000000', details: 'Kernel panic — check dmesg' },
  { id: 's5', timestamp: '2026-03-08 14:15:00', level: 'info', source: 'cron', message: 'CMD (/usr/local/bin/backup.sh)', },
  { id: 's6', timestamp: '2026-03-08 14:12:00', level: 'warning', source: 'ufw', message: '[UFW BLOCK] IN=eth0 OUT= SRC=185.220.101.1 DST=10.0.0.5 PROTO=TCP DPT=443', details: 'Tor exit node blocked' },
];

export const firewallLogs: LogEntry[] = [
  { id: 'f1', timestamp: '2026-03-08 14:26:00', level: 'warning', source: 'iptables', message: 'DROP IN=eth0 SRC=45.33.32.156 DST=10.0.0.5 PROTO=TCP DPT=22', details: 'SSH scan from known malicious IP' },
  { id: 'f2', timestamp: '2026-03-08 14:25:30', level: 'info', source: 'ufw', message: 'ALLOW IN=eth0 SRC=192.168.1.10 DST=10.0.0.5 PROTO=TCP DPT=443', },
  { id: 'f3', timestamp: '2026-03-08 14:24:00', level: 'error', source: 'fail2ban', message: 'Ban 203.0.113.42 — Found 5 failures in last 600s', details: 'sshd jail triggered' },
  { id: 'f4', timestamp: '2026-03-08 14:22:00', level: 'critical', source: 'snort', message: 'ALERT: [1:2100498:7] GPL ATTACK_RESPONSE id check returned root', details: 'Possible root compromise via remote exploit' },
  { id: 'f5', timestamp: '2026-03-08 14:20:00', level: 'warning', source: 'iptables', message: 'DROP IN=eth0 SRC=198.51.100.23 DST=10.0.0.5 PROTO=UDP DPT=53', details: 'DNS amplification attempt' },
];

export const services: ServiceStatus[] = [
  { name: 'sshd', status: 'running', pid: 1234, uptime: '15d 4h', cpu: 0.1, memory: 12, description: 'OpenSSH Server' },
  { name: 'nginx', status: 'running', pid: 2345, uptime: '15d 4h', cpu: 1.2, memory: 48, description: 'Web Server' },
  { name: 'fail2ban', status: 'running', pid: 3456, uptime: '15d 4h', cpu: 0.3, memory: 24, description: 'Intrusion Prevention' },
  { name: 'ufw', status: 'running', pid: 4567, uptime: '15d 4h', cpu: 0.0, memory: 8, description: 'Firewall' },
  { name: 'clamav', status: 'running', pid: 5678, uptime: '2d 8h', cpu: 2.1, memory: 256, description: 'Antivirus Scanner' },
  { name: 'auditd', status: 'running', pid: 6789, uptime: '15d 4h', cpu: 0.2, memory: 16, description: 'Audit Daemon' },
  { name: 'rsyslog', status: 'running', pid: 7890, uptime: '15d 4h', cpu: 0.1, memory: 20, description: 'System Logger' },
  { name: 'cron', status: 'running', pid: 8901, uptime: '15d 4h', cpu: 0.0, memory: 4, description: 'Task Scheduler' },
  { name: 'postfix', status: 'stopped', cpu: 0, memory: 0, description: 'Mail Server' },
  { name: 'mysql', status: 'failed', cpu: 0, memory: 0, description: 'Database Server' },
  { name: 'docker', status: 'running', pid: 9012, uptime: '10d 2h', cpu: 3.5, memory: 384, description: 'Container Runtime' },
  { name: 'rkhunter', status: 'inactive', cpu: 0, memory: 0, description: 'Rootkit Hunter' },
];

export const securityAlerts: SecurityAlert[] = [
  { id: 'sa1', severity: 'critical', title: 'Root Login Attempt via SSH', description: 'Multiple failed root login attempts detected from 203.0.113.42. IP banned by fail2ban.', timestamp: '2026-03-08 14:22:58', resolved: false },
  { id: 'sa2', severity: 'high', title: 'Unauthorized Sudo Command', description: 'User john attempted to run "rm -rf /" with sudo privileges. Command was blocked.', timestamp: '2026-03-08 14:18:45', resolved: false },
  { id: 'sa3', severity: 'high', title: 'Kernel NULL Pointer Dereference', description: 'Potential kernel exploit or driver issue detected. Investigate dmesg output.', timestamp: '2026-03-08 14:18:00', resolved: false },
  { id: 'sa4', severity: 'medium', title: 'OOM Killer Activated', description: 'Java process (PID 3421) was killed due to memory exhaustion. Check for memory leaks.', timestamp: '2026-03-08 14:25:00', resolved: true },
  { id: 'sa5', severity: 'critical', title: 'IDS Alert: Root Compromise', description: 'Snort detected possible root compromise via remote exploit on port 443.', timestamp: '2026-03-08 14:22:00', resolved: false },
  { id: 'sa6', severity: 'low', title: 'Filesystem Error Detected', description: 'EXT4 filesystem error on /dev/sda1. Run fsck at next maintenance window.', timestamp: '2026-03-08 14:20:00', resolved: false },
  { id: 'sa7', severity: 'medium', title: 'DNS Amplification Attempt', description: 'Blocked UDP traffic from 198.51.100.23 targeting DNS port. Firewall rule active.', timestamp: '2026-03-08 14:20:00', resolved: true },
];
