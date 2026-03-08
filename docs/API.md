# Linux Monitor API Reference

The agent exposes a REST API on port 5000 (configurable). All endpoints return JSON. The dashboard uses `/api/all` to fetch all data in one request.

**Base URL:** `http://<agent-host>:5000`

---

## How It Works

1. **Agent** runs on the Linux server and collects real-time data (logs, processes, services, etc.).
2. **Dashboard** (React frontend) connects to the agent URL and fetches data on an interval (default 5 seconds).
3. **Single bulk endpoint** (`POST /api/all`) accepts optional credentials for root-only checks (UFW, PM2, databases, SSH sessions).

---

## Authentication / Credentials

Some endpoints require root/sudo or DB passwords. The dashboard can send credentials via **POST /api/all** with JSON body:

```json
{
  "credentials": {
    "sudoUser": "root",
    "sudoPassword": "your-sudo-password",
    "mysqlPassword": "mysql-root-password",
    "pgPassword": "postgres-password",
    "pm2Users": "root,www-data,deploy"
  }
}
```

- **sudoPassword** – Used for UFW, PM2 (when run as root), active SSH sessions, last logins
- **mysqlPassword** – For MySQL/MariaDB (MYSQL_PWD)
- **pgPassword** – For PostgreSQL (PGPASSWORD)
- **pm2Users** – Comma-separated users to check PM2 for (e.g. root, www-data)

---

## Endpoints

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check. Returns `{"status":"ok","timestamp":"..."}` |

### Bulk (all-in-one)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/all` | Returns all data in one response (metrics, logs, services, alerts, firewall, databases, PM2, etc.) |
| POST | `/api/all` | Same as GET, but accepts `{"credentials":{...}}` in body for privileged checks |

### Metrics & System

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/metrics` | CPU, memory, disk I/O, network, swap, load average |
| GET | `/api/system` | Uptime, network interfaces, Docker containers, CPU temp, pending updates |

### Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/logs/auth` | Auth log entries (`/var/log/auth.log`) |
| GET | `/api/logs/syslog` | System log entries (`/var/log/syslog`) |
| GET | `/api/logs/firewall` | UFW + fail2ban log entries |

### Services & Alerts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/services` | systemd service status (sshd, nginx, fail2ban, etc.) |
| GET | `/api/alerts` | Security alerts (failed logins, sudo violations, OOM, etc.) |

### Firewall (UFW)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/firewall` | UFW status, blocked IPs, allowed IPs |
| POST | `/api/firewall/block` | Block IP. Body: `{"ip":"1.2.3.4"}` |
| POST | `/api/firewall/allow` | Allow IP. Body: `{"ip":"1.2.3.4"}` |
| POST | `/api/firewall/unblock` | Remove rule. Body: `{"ip":"1.2.3.4"}` or `{"rule_num":"5"}` |

### Databases

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/databases` | MySQL/MariaDB, PostgreSQL, Redis status |

### PM2

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/pm2` | PM2 process list (requires pm2 in PATH) |

### Malware & Compliance

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/malware` | ClamAV, rkhunter status |
| GET | `/api/compliance` | CIS/NIST-style compliance checks |
| GET | `/api/efficiency` | Efficiency hints (CPU, memory usage) |

### Processes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/processes/<pid>` | Detailed info for process by PID |
| GET | `/api/processes/root` | Processes running as root |
| GET | `/api/processes/top` | Top processes by memory |

### Network & Disks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ports` | Listening ports and associated processes |
| GET | `/api/disks` | Disk usage per partition |

---

## Response Examples

### GET /api/health

```json
{
  "status": "ok",
  "timestamp": "2026-03-08T12:00:00.000000"
}
```

### GET /api/all (partial)

```json
{
  "metrics": [
    {"label": "CPU Usage", "value": 12.5, "max": 100, "unit": "%"},
    {"label": "Memory", "value": 4.2, "max": 16, "unit": "GB"}
  ],
  "authLogs": [...],
  "services": [...],
  "firewall": {"ufw_available": true, "blocked": [], "allowed": []},
  "databases": [...],
  "pm2": {"available": true, "processes": [...]},
  "activeSshSessions": [...],
  "lastLogins": [...],
  "hostname": "myserver",
  "timestamp": "2026-03-08T12:00:00"
}
```

### POST /api/firewall/block

**Request:** `{"ip": "192.168.1.100"}`  
**Success:** `{"success": true, "message": "Blocked 192.168.1.100"}`  
**Error:** `{"success": false, "error": "UFW command failed"}`

---

## CORS

The agent enables CORS, so the dashboard can call it from a different origin (e.g. `localhost:8080` → `192.168.1.100:5000`).
