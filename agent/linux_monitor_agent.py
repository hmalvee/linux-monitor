#!/usr/bin/env python3
"""
Linux Monitor - Agent Script
================================
Lightweight Python agent that collects real Linux system data
and serves it via a REST API for the SecMon dashboard.

Requirements:
    pip install flask flask-cors psutil

Usage:
    python3 agent/linux_monitor_agent.py [--port 5000] [--host 0.0.0.0]

The agent collects:
    - System metrics (CPU, memory, disk, network, swap, load)
    - Authentication logs (/var/log/auth.log)
    - System logs (/var/log/syslog)
    - Firewall logs (UFW, iptables, fail2ban)
    - Service statuses (via systemctl)
    - Security alerts (failed logins, sudo violations, etc.)

No database required - all data is collected in real-time.
"""

import argparse
import json
import os
import re
import socket
import subprocess
import time
from datetime import datetime
from functools import lru_cache

try:
    import psutil
except ImportError:
    print("ERROR: psutil is required. Install with: pip install psutil")
    exit(1)

try:
    from flask import Flask, jsonify, request
    from flask_cors import CORS
except ImportError:
    print("ERROR: flask and flask-cors are required.")
    print("Install with: pip install flask flask-cors")
    exit(1)

app = Flask(__name__)
CORS(app)

# ─── Configuration ───────────────────────────────────────────────────────────

LOG_LINES = 50  # Number of recent log lines to return
SERVICES_TO_MONITOR = [
    "sshd", "nginx", "apache2", "fail2ban", "ufw",
    "clamav-daemon", "auditd", "rsyslog", "cron",
    "postfix", "mysql", "mariadb", "postgresql",
    "docker", "containerd", "rkhunter",
    "named", "bind9", "redis-server", "memcached",
]

LOG_FILES = {
    "auth": ["/var/log/auth.log", "/var/log/secure"],
    "syslog": ["/var/log/syslog", "/var/log/messages"],
    "firewall": ["/var/log/ufw.log", "/var/log/iptables.log"],
    "fail2ban": ["/var/log/fail2ban.log"],
    "kern": ["/var/log/kern.log"],
}

# ─── Helpers ─────────────────────────────────────────────────────────────────

def read_log_file(paths, lines=LOG_LINES):
    """Read the last N lines from the first available log file."""
    for path in paths:
        if os.path.exists(path) and os.access(path, os.R_OK):
            try:
                result = subprocess.run(
                    ["tail", "-n", str(lines), path],
                    capture_output=True, text=True, timeout=5
                )
                if result.returncode == 0:
                    return parse_log_lines(result.stdout.strip().split("\n"), path)
            except (subprocess.TimeoutExpired, Exception):
                continue
    return []


def lookup_ip(ip):
    """Reverse DNS lookup for IP. Returns hostname or None on timeout/failure."""
    if not ip or ip in ("-", "::1", "0.0.0.0"):
        return None
    try:
        old = socket.getdefaulttimeout()
        socket.setdefaulttimeout(2)
        name, _, _ = socket.gethostbyaddr(ip)
        socket.setdefaulttimeout(old)
        return name
    except (socket.herror, socket.gaierror, socket.timeout, OSError):
        return None


def get_active_ssh_sessions(credentials=None):
    """Get current active login sessions (from `w` command). Includes IP lookup."""
    sessions = []
    sudo_pass = (credentials or {}).get("sudoPassword")
    out = ""
    try:
        cmd = ["w", "-h", "-i"]
        if sudo_pass:
            proc = subprocess.Popen(
                ["sudo", "-S"] + cmd,
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                text=True
            )
            out, _ = proc.communicate(input=(sudo_pass or "") + "\n", timeout=5)
        if not out or not out.strip():
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            out = r.stdout or ""
        for line in out.strip().split("\n"):
            if not line:
                continue
            parts = line.split(None, 7)
            if len(parts) < 5:
                continue
            user, tty, from_part = parts[0], parts[1], parts[2]
            login_time = parts[3] if len(parts) > 3 else "-"
            idle = parts[4] if len(parts) > 4 else "-"
            what = parts[7] if len(parts) > 7 else "-"
            ip = from_part if (re.match(r"^\d+\.\d+\.\d+\.\d+$", from_part) or re.match(r"^[a-fA-F0-9:]+$", from_part)) else "-"
            hostname = lookup_ip(ip) if ip != "-" else None
            sessions.append({
                "user": user,
                "tty": tty,
                "login_time": login_time,
                "idle": idle,
                "what": what[:60] if what else "-",
                "ip": ip or "-",
                "hostname": hostname,
            })
        return sessions[:30]
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        return []


def get_last_logins(credentials=None):
    """Get last login info (from `last -n`). Includes IP lookup."""
    logins = []
    sudo_pass = (credentials or {}).get("sudoPassword")
    out = ""
    try:
        cmd = ["last", "-n", "25", "-i"]
        if sudo_pass:
            proc = subprocess.Popen(
                ["sudo", "-S"] + cmd,
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                text=True
            )
            out, _ = proc.communicate(input=(sudo_pass or "") + "\n", timeout=5)
        if not out or not out.strip():
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
            out = r.stdout or ""
        for line in out.strip().split("\n"):
            if not line or line.startswith("wtmp begins"):
                continue
            parts = line.split()
            if len(parts) < 3:
                continue
            user = parts[0]
            tty = parts[1] if len(parts) > 1 else "-"
            ip = "-"
            for i, p in enumerate(parts[2:], 2):
                if re.match(r"^\d+\.\d+\.\d+\.\d+$", p) or re.match(r"^[a-fA-F0-9:]+$", p):
                    ip = p
                    date_str = " ".join(parts[i + 1:]) if i + 1 < len(parts) else "-"
                    break
            else:
                date_str = " ".join(parts[2:]) if len(parts) > 2 else "-"
            hostname = lookup_ip(ip) if ip != "-" else None
            logins.append({
                "user": user,
                "tty": tty,
                "ip": ip,
                "hostname": hostname,
                "date": date_str,
            })
        return logins[:25]
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        return []


def parse_log_lines(lines, source_file):
    """Parse raw log lines into structured entries."""
    entries = []
    for i, line in enumerate(lines):
        if not line.strip():
            continue
        level = classify_log_level(line)
        # Try to extract timestamp and source
        timestamp = extract_timestamp(line)
        source = extract_source(line)
        entries.append({
            "id": f"log-{hash(line) % 100000}-{i}",
            "timestamp": timestamp or datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "level": level,
            "source": source or os.path.basename(source_file),
            "message": line.strip(),
            "details": None,
        })
    return list(reversed(entries))  # Most recent first


def classify_log_level(line):
    """Classify a log line's severity."""
    line_lower = line.lower()
    if any(w in line_lower for w in ["crit", "panic", "emerg", "fatal", "kernel bug"]):
        return "critical"
    if any(w in line_lower for w in ["error", "fail", "denied", "refused", "invalid", "ban "]):
        return "error"
    if any(w in line_lower for w in ["warn", "block", "drop", "timeout", "retry"]):
        return "warning"
    return "info"


def extract_timestamp(line):
    """Try to extract a timestamp from a log line."""
    # Standard syslog format: "Mar  8 14:23:01"
    match = re.match(r'^(\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})', line)
    if match:
        try:
            ts = datetime.strptime(f"{datetime.now().year} {match.group(1)}", "%Y %b %d %H:%M:%S")
            return ts.strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            pass
    # ISO format
    match = re.match(r'^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})', line)
    if match:
        return match.group(1).replace("T", " ")
    return None


def extract_source(line):
    """Try to extract the source program from a log line."""
    # Syslog format: "hostname program[pid]:"
    match = re.match(r'^\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2}\s+\S+\s+(\S+?)[\[:]', line)
    if match:
        return match.group(1)
    return None


def get_service_status(service_name):
    """Get status of a systemd service."""
    try:
        result = subprocess.run(
            ["systemctl", "show", service_name,
             "--property=ActiveState,SubState,MainPID,ExecMainStartTimestamp",
             "--no-pager"],
            capture_output=True, text=True, timeout=5
        )
        if result.returncode != 0:
            return None

        props = {}
        for line in result.stdout.strip().split("\n"):
            if "=" in line:
                key, val = line.split("=", 1)
                props[key.strip()] = val.strip()

        active = props.get("ActiveState", "unknown")
        pid = int(props.get("MainPID", 0))

        status_map = {
            "active": "running",
            "inactive": "inactive",
            "failed": "failed",
            "deactivating": "stopped",
            "activating": "running",
        }

        cpu_pct = 0.0
        mem_mb = 0
        uptime_str = None

        if pid > 0:
            try:
                proc = psutil.Process(pid)
                cpu_pct = round(proc.cpu_percent(interval=0.1), 1)
                mem_mb = round(proc.memory_info().rss / 1024 / 1024, 0)
                uptime_secs = time.time() - proc.create_time()
                days = int(uptime_secs // 86400)
                hours = int((uptime_secs % 86400) // 3600)
                uptime_str = f"{days}d {hours}h"
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass

        return {
            "name": service_name,
            "status": status_map.get(active, "inactive"),
            "pid": pid if pid > 0 else None,
            "uptime": uptime_str,
            "cpu": cpu_pct,
            "memory": int(mem_mb),
            "description": get_service_description(service_name),
        }
    except (subprocess.TimeoutExpired, Exception):
        return None


def get_service_description(name):
    """Get a human-readable description for known services."""
    descriptions = {
        "sshd": "OpenSSH Server",
        "nginx": "Web Server (Nginx)",
        "apache2": "Web Server (Apache)",
        "fail2ban": "Intrusion Prevention",
        "ufw": "Firewall (UFW)",
        "clamav-daemon": "Antivirus Scanner",
        "auditd": "Audit Daemon",
        "rsyslog": "System Logger",
        "cron": "Task Scheduler",
        "postfix": "Mail Server",
        "mysql": "MySQL Database",
        "mariadb": "MariaDB Database",
        "postgresql": "PostgreSQL Database",
        "docker": "Container Runtime",
        "containerd": "Container Daemon",
        "rkhunter": "Rootkit Hunter",
        "named": "DNS Server (BIND)",
        "bind9": "DNS Server (BIND9)",
        "redis-server": "Redis Cache",
        "memcached": "Memcached",
    }
    return descriptions.get(name, name)


def generate_security_alerts(auth_logs, sys_logs):
    """Analyze logs and generate security alerts."""
    alerts = []
    alert_id = 0

    for log in auth_logs:
        msg = log["message"].lower()
        if "failed password" in msg and "root" in msg:
            alert_id += 1
            alerts.append({
                "id": f"alert-{alert_id}",
                "severity": "critical",
                "title": "Failed Root Login Attempt",
                "description": log["message"],
                "timestamp": log["timestamp"],
                "resolved": False,
            })
        elif "failed password" in msg or "authentication failure" in msg:
            alert_id += 1
            alerts.append({
                "id": f"alert-{alert_id}",
                "severity": "high",
                "title": "Failed Authentication",
                "description": log["message"],
                "timestamp": log["timestamp"],
                "resolved": False,
            })
        elif "command not allowed" in msg or "not in sudoers" in msg:
            alert_id += 1
            alerts.append({
                "id": f"alert-{alert_id}",
                "severity": "critical",
                "title": "Unauthorized Sudo Attempt",
                "description": log["message"],
                "timestamp": log["timestamp"],
                "resolved": False,
            })

    for log in sys_logs:
        msg = log["message"].lower()
        if "oom" in msg or "out of memory" in msg:
            alert_id += 1
            alerts.append({
                "id": f"alert-{alert_id}",
                "severity": "medium",
                "title": "OOM Killer Activated",
                "description": log["message"],
                "timestamp": log["timestamp"],
                "resolved": False,
            })
        elif "kernel bug" in msg or "null pointer" in msg:
            alert_id += 1
            alerts.append({
                "id": f"alert-{alert_id}",
                "severity": "critical",
                "title": "Kernel Error Detected",
                "description": log["message"],
                "timestamp": log["timestamp"],
                "resolved": False,
            })

    # Deduplicate by title (keep first 20)
    seen = set()
    unique = []
    for a in alerts:
        if a["title"] not in seen:
            seen.add(a["title"])
            unique.append(a)
    return unique[:20]


# ─── Firewall (UFW) IP management ────────────────────────────────────────────

def get_ufw_rules(credentials=None):
    """Get UFW status and list of blocked/denied rules. Returns blocked IPs with rule numbers."""
    blocked = []
    allowed_custom = []
    ufw_available = False
    cmd = ["ufw", "status", "numbered"]
    sudo_pass = (credentials or {}).get("sudoPassword")
    sudo_user = (credentials or {}).get("sudoUser") or "root"
    try:
        if sudo_pass:
            proc = subprocess.Popen(
                ["sudo", "-u", sudo_user, "-S"] + cmd,
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                text=True
            )
            out, err = proc.communicate(input=(sudo_pass or "") + "\n", timeout=10)
            result = type("Result", (), {"returncode": proc.returncode, "stdout": out, "stderr": err})()
        else:
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        if result.returncode == 0:
            ufw_available = True
            for line in result.stdout.split("\n"):
                line_stripped = line.strip()
                num_m = re.search(r"\[\s*(\d+)\s*\]", line_stripped)
                rule_num = num_m.group(1) if num_m else None
                line_lower = line_stripped.lower()
                # UFW format: [ N ] Anywhere DENY IN 192.168.1.100 (deny from IP)
                # Or: [ N ] 192.168.1.100 DENY IN Anywhere
                if "deny" in line_lower:
                    m = re.search(r"deny\s+in\s+([\d.:a-fA-F/]+)\s*$|\[\s*\d+\s*\]\s*([\d.:a-fA-F/]+)\s+.*deny", line_lower)
                    if m:
                        ip = (m.group(1) or m.group(2) or "").strip()
                        if ip and ip not in ("anywhere", "any"):
                            blocked.append({"ip": ip, "rule": line_stripped, "rule_num": rule_num, "type": "deny"})
                    continue
                if "allow" in line_lower:
                    m = re.search(r"allow\s+in\s+([\d.:a-fA-F/]+)\s*$|allow\s+from\s+([\d.:a-fA-F/]+)", line_lower)
                    if m:
                        ip = (m.group(1) or m.group(2) or "").strip()
                        if ip and ip not in ("anywhere", "any", "0.0.0.0/0"):
                            allowed_custom.append({"ip": ip, "rule": line_stripped, "rule_num": rule_num, "type": "allow"})
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        pass
    return {"ufw_available": ufw_available, "blocked": blocked, "allowed": allowed_custom}


def run_ufw_command(allow: bool, ip: str):
    """Block or allow an IP via UFW. Requires root/sudo."""
    if not re.match(r"^[\d.:a-fA-F/]+$", ip):
        return False, "Invalid IP format"
    try:
        if allow:
            cmd = ["ufw", "allow", "from", ip]
        else:
            cmd = ["ufw", "deny", "from", ip]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return False, result.stderr.strip() or "UFW command failed"
        subprocess.run(["ufw", "status", "reload"], capture_output=True, timeout=5)
        return True, None
    except Exception as e:
        return False, str(e)


def run_ufw_delete_rule(rule_num_or_ip: str, by_ip: bool = False):
    """Delete UFW rule by number or by IP. Requires root/sudo."""
    try:
        if by_ip:
            result = subprocess.run(
                ["ufw", "delete", "deny", "from", rule_num_or_ip],
                capture_output=True, text=True, timeout=10
            )
        else:
            result = subprocess.run(
                ["ufw", "delete", rule_num_or_ip],
                capture_output=True, text=True, timeout=10
            )
        if result.returncode != 0:
            return False, result.stderr.strip() or "Delete failed"
        subprocess.run(["ufw", "status", "reload"], capture_output=True, timeout=5)
        return True, None
    except Exception as e:
        return False, str(e)


# ─── Database monitoring ──────────────────────────────────────────────────────

def get_database_status(credentials=None):
    """Get MySQL/MariaDB, PostgreSQL, Redis status and databases."""
    dbs = []
    mysql_pass = (credentials or {}).get("mysqlPassword")
    pg_pass = (credentials or {}).get("pgPassword")
    my_env = {**os.environ}
    if mysql_pass:
        my_env["MYSQL_PWD"] = mysql_pass
    if pg_pass:
        my_env["PGPASSWORD"] = pg_pass

    # MySQL / MariaDB
    for cmd, name in [(["mysql", "-e", "SHOW DATABASES"], "MySQL"), (["mariadb", "-e", "SHOW DATABASES"], "MariaDB")]:
        try:
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=5, env=my_env)
            if r.returncode == 0:
                databases = [l.strip() for l in r.stdout.split("\n") if l.strip() and l.strip() not in ("Database", "information_schema", "performance_schema", "mysql", "sys")]
                dbs.append({"type": name, "available": True, "databases": databases[:20]})
            else:
                dbs.append({"type": name, "available": False, "databases": [], "error": r.stderr[:200]})
        except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
            dbs.append({"type": name, "available": False, "databases": [], "error": "Not installed"})
    # PostgreSQL
    try:
        r = subprocess.run(
            ["psql", "-U", "postgres", "-t", "-c", "SELECT datname FROM pg_database WHERE datistemplate = false"],
            capture_output=True, text=True, timeout=5, env={**os.environ, "PGPASSWORD": pg_pass or os.environ.get("PGPASSWORD", "")}
        )
        if r.returncode == 0:
            databases = [l.strip() for l in r.stdout.split("\n") if l.strip()]
            dbs.append({"type": "PostgreSQL", "available": True, "databases": databases[:20]})
        else:
            err = (r.stderr or r.stdout or "Access denied or not installed")[:200].strip()
            dbs.append({"type": "PostgreSQL", "available": False, "databases": [], "error": err or "Access denied or not installed"})
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        dbs.append({"type": "PostgreSQL", "available": False, "databases": [], "error": "Not installed"})
    # Redis
    try:
        r = subprocess.run(["redis-cli", "INFO", "keyspace"], capture_output=True, text=True, timeout=3)
        if r.returncode == 0:
            dbs.append({"type": "Redis", "available": True, "databases": [r.stdout.strip() or "connected"]})
        else:
            dbs.append({"type": "Redis", "available": False, "databases": [], "error": "Not running"})
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        dbs.append({"type": "Redis", "available": False, "databases": [], "error": "Not installed"})
    return dbs


# ─── PM2 process monitoring ───────────────────────────────────────────────────

def _parse_pm2_output(stdout, run_as_user=None):
    """Parse pm2 jlist output into process list. run_as_user tags each process."""
    processes = []
    start = stdout.find("[")
    if start < 0:
        return []
    data = json.loads(stdout[start:])
    for proc in (data if isinstance(data, list) else []):
        pm2_env = proc.get("pm2_env", {}) or proc
        name = pm2_env.get("name", proc.get("name", "?"))
        status = "online" if pm2_env.get("status") == "online" else pm2_env.get("status", "unknown")
        mem = proc.get("monit", {}).get("memory", 0) or 0
        cpu = proc.get("monit", {}).get("cpu", 0) or 0
        uptime = pm2_env.get("pm_uptime")
        uptime_str = None
        if uptime:
            diff = int((time.time() * 1000 - uptime) / 1000)
            uptime_str = f"{diff // 86400}d {(diff % 86400) // 3600}h" if diff > 86400 else f"{diff // 3600}h {(diff % 3600) // 60}m"
        p = {
            "name": name,
            "status": status,
            "pid": proc.get("pid"),
            "uptime": uptime_str,
            "memory": round(mem / 1024 / 1024, 1),
            "cpu": round(cpu, 1),
            "restarts": pm2_env.get("restart_time", 0),
        }
        if run_as_user:
            p["user"] = run_as_user
        processes.append(p)
    return processes


def get_pm2_processes(credentials=None):
    """Get PM2 process list from current user and optionally other users (root, etc.)."""
    all_processes = []
    sudo_pass = (credentials or {}).get("sudoPassword")
    pm2_users_raw = (credentials or {}).get("pm2Users") or ""
    pm2_users = [u.strip() for u in pm2_users_raw.split(",") if u.strip()] if pm2_users_raw else []
    if not pm2_users and sudo_pass:
        pm2_users = ["root"]

    try:
        # Try current user first (no sudo)
        r = subprocess.run(["pm2", "jlist"], capture_output=True, text=True, timeout=10)
        if r.returncode == 0 and r.stdout:
            procs = _parse_pm2_output(r.stdout, run_as_user=os.environ.get("USER", "current"))
            for p in procs:
                p["user"] = p.get("user") or os.environ.get("USER", "current")
            all_processes.extend(procs)

        # Try each user with sudo
        for sudo_user in pm2_users:
            if not sudo_pass:
                break
            proc = subprocess.Popen(
                ["sudo", "-u", sudo_user, "-S", "pm2", "jlist"],
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                text=True
            )
            out, err = proc.communicate(input=(sudo_pass or "") + "\n", timeout=10)
            if proc.returncode == 0 and out:
                procs = _parse_pm2_output(out, run_as_user=sudo_user)
                all_processes.extend(procs)

        if not all_processes:
            return {"available": False, "processes": [], "error": "PM2 not found or no processes"}
        return {"available": True, "processes": all_processes}
    except (subprocess.TimeoutExpired, FileNotFoundError, json.JSONDecodeError, Exception):
        return {"available": False, "processes": [], "error": "PM2 not installed or no processes"}


# ─── Malware / security scanning ──────────────────────────────────────────────

def get_malware_status():
    """Get ClamAV and rkhunter status, last scan info."""
    status = {"clamav": {}, "rkhunter": {}, "overall": "unknown"}
    # ClamAV
    try:
        r = subprocess.run(["freshclam", "--version"], capture_output=True, text=True, timeout=5)
        status["clamav"]["version"] = r.stdout.strip() or r.stderr.strip() if r.returncode == 0 else "?"
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        status["clamav"]["version"] = None
    try:
        r = subprocess.run(["clamscan", "--version"], capture_output=True, text=True, timeout=5)
        status["clamav"]["engine"] = r.stdout.strip().split()[-1] if r.returncode == 0 else None
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        status["clamav"]["engine"] = None
    # ClamAV last scan log
    for path in ["/var/log/clamav/freshclam.log", "/var/log/clamav/clamav.log"]:
        if os.path.exists(path) and os.access(path, os.R_OK):
            try:
                r = subprocess.run(["tail", "-5", path], capture_output=True, text=True, timeout=3)
                status["clamav"]["last_log"] = r.stdout.strip()[-500:] if r.returncode == 0 else None
                break
            except Exception:
                pass
    status["clamav"]["available"] = status["clamav"].get("engine") is not None
    # rkhunter
    rkh_log = "/var/log/rkhunter.log"
    if os.path.exists(rkh_log) and os.access(rkh_log, os.R_OK):
        try:
            r = subprocess.run(["tail", "-30", rkh_log], capture_output=True, text=True, timeout=5)
            lines = r.stdout.strip().split("\n")[-10:] if r.returncode == 0 else []
            status["rkhunter"]["last_check"] = "\n".join(lines)
            status["rkhunter"]["available"] = True
        except Exception:
            status["rkhunter"]["available"] = False
    else:
        status["rkhunter"]["available"] = False
        status["rkhunter"]["last_check"] = "rkhunter not run or log inaccessible"
    # Overall
    if status["clamav"]["available"] or status["rkhunter"]["available"]:
        status["overall"] = "ok"
    else:
        status["overall"] = "none"
    return status


# ─── Compliance (CIS/NIST style) ──────────────────────────────────────────────

def get_compliance_checks():
    """Run basic CIS-style compliance checks. Returns pass/fail per control."""
    checks = []
    # Firewall enabled
    try:
        r = subprocess.run(["ufw", "status"], capture_output=True, text=True, timeout=5)
        fw_on = r.returncode == 0 and "active" in (r.stdout or "").lower()
        checks.append({
            "id": "firewall-enabled",
            "framework": "CIS",
            "title": "Firewall (UFW) Active",
            "status": "pass" if fw_on else "fail",
            "recommendation": "Enable UFW: ufw enable" if not fw_on else None,
        })
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        checks.append({"id": "firewall-enabled", "framework": "CIS", "title": "Firewall (UFW) Active", "status": "fail", "recommendation": "Install UFW: apt install ufw"})
    # SSH running
    ssh = get_service_status("sshd")
    checks.append({
        "id": "sshd-running",
        "framework": "CIS",
        "title": "SSH Service Running",
        "status": "pass" if ssh and ssh.get("status") == "running" else "fail",
        "recommendation": "Start SSH: systemctl start sshd" if not (ssh and ssh.get("status") == "running") else None,
    })
    # Fail2ban or intrusion prevention
    f2b = get_service_status("fail2ban")
    checks.append({
        "id": "intrusion-prevention",
        "framework": "CIS",
        "title": "Intrusion Prevention (fail2ban)",
        "status": "pass" if f2b and f2b.get("status") == "running" else "warn",
        "recommendation": "Install fail2ban: apt install fail2ban" if not f2b else None,
    })
    # Antivirus (ClamAV)
    mal = get_malware_status()
    clam = mal.get("clamav", {}).get("available", False)
    checks.append({
        "id": "antivirus",
        "framework": "NIST",
        "title": "Antivirus (ClamAV) Installed",
        "status": "pass" if clam else "warn",
        "recommendation": "Install ClamAV: apt install clamav clamav-daemon" if not clam else None,
    })
    # Audit logging
    try:
        aud_ok = os.path.exists("/var/log/syslog") and os.access("/var/log/syslog", os.R_OK)
        for svc in ["rsyslog", "auditd"]:
            try:
                r = subprocess.run(["systemctl", "is-active", svc], capture_output=True, text=True, timeout=2)
                if r.returncode == 0 and "active" in (r.stdout or "").lower():
                    aud_ok = True
                    break
            except Exception:
                pass
        checks.append({"id": "audit-logging", "framework": "SOC2", "title": "Audit Logging Active", "status": "pass" if aud_ok else "warn", "recommendation": "Ensure rsyslog or auditd is running" if not aud_ok else None})
    except Exception:
        checks.append({"id": "audit-logging", "framework": "SOC2", "title": "Audit Logging Active", "status": "warn", "recommendation": "Ensure rsyslog or auditd is running"})
    return checks


# ─── Compute Efficiency ───────────────────────────────────────────────────────

def get_efficiency_hints():
    """Identify over-provisioned or idle resources (cost optimization)."""
    hints = []
    try:
        cpu = psutil.cpu_percent(interval=0.5)
        mem = psutil.virtual_memory()
        load = os.getloadavg()[0]
        cores = psutil.cpu_count() or 1
        # CPU idle
        if cpu < 15 and load < 1:
            hints.append({
                "type": "cpu",
                "severity": "info",
                "title": "Low CPU utilization",
                "description": f"CPU at {cpu:.0f}% — consider rightsizing or consolidating workloads",
            })
        # Memory
        mem_pct = mem.percent
        if mem_pct < 30:
            hints.append({
                "type": "memory",
                "severity": "info",
                "title": "Low memory usage",
                "description": f"Memory at {mem_pct:.0f}% — potential over-provisioning",
            })
        elif mem_pct > 90:
            hints.append({
                "type": "memory",
                "severity": "warn",
                "title": "High memory usage",
                "description": f"Memory at {mem_pct:.0f}% — consider upgrading or optimizing",
            })
    except Exception:
        pass
    return hints


# ─── Root processes & process monitoring ─────────────────────────────────────

def get_root_processes(limit=50):
    """List processes running as root (security concern - least privilege)."""
    procs = []
    try:
        for proc in psutil.process_iter(["pid", "name", "username", "cpu_percent", "memory_info"]):
            try:
                pinfo = proc.info
                user = pinfo.get("username") or proc.username()
                if user == "root":
                    mem = pinfo.get("memory_info")
                    rss_mb = round(mem.rss / 1024 / 1024, 1) if mem else 0
                    try:
                        cpu = round(proc.cpu_percent(interval=0), 1)
                    except (psutil.NoSuchProcess, psutil.AccessDenied):
                        cpu = 0
                    procs.append({
                        "pid": pinfo.get("pid"),
                        "name": pinfo.get("name") or proc.name(),
                        "user": user,
                        "cpu": cpu,
                        "memory_mb": rss_mb,
                        "cmdline": proc.cmdline()[:3] if proc.cmdline() else [],
                    })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        procs.sort(key=lambda x: x.get("memory_mb", 0), reverse=True)
        return {"root_count": len(procs), "processes": procs[:limit]}
    except Exception as e:
        return {"root_count": 0, "processes": [], "error": str(e)}


def get_top_processes(limit=15):
    """Top processes by memory with user info."""
    procs = []
    try:
        for proc in psutil.process_iter(["pid", "name", "username", "memory_info"]):
            try:
                pinfo = proc.info
                mem = pinfo.get("memory_info")
                rss_mb = mem.rss / 1024 / 1024 if mem else 0
                if rss_mb < 5:
                    continue
                user = pinfo.get("username") or proc.username()
                procs.append({
                    "pid": pinfo.get("pid"),
                    "name": pinfo.get("name") or proc.name(),
                    "user": user,
                    "memory_mb": round(rss_mb, 1),
                    "is_root": user == "root",
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        procs.sort(key=lambda x: x["memory_mb"], reverse=True)
        return {"processes": procs[:limit]}
    except Exception as e:
        return {"processes": [], "error": str(e)}


def get_listening_ports(limit=30):
    """List listening ports and associated process."""
    conns = []
    seen = set()
    try:
        for c in psutil.net_connections(kind="inet"):
            if c.status != "LISTEN":
                continue
            laddr = c.laddr
            if not laddr:
                continue
            key = (laddr.ip, laddr.port)
            if key in seen:
                continue
            seen.add(key)
            proc_name = None
            proc_user = None
            if c.pid:
                try:
                    p = psutil.Process(c.pid)
                    proc_name = p.name()
                    proc_user = p.username()
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            conns.append({
                "port": laddr.port,
                "ip": laddr.ip,
                "pid": c.pid,
                "process": proc_name,
                "user": proc_user,
                "is_root": proc_user == "root" if proc_user else False,
            })
        conns.sort(key=lambda x: x["port"])
        return {"ports": conns[:limit]}
    except (psutil.AccessDenied, Exception):
        return {"ports": []}


def get_process_detail(pid: int):
    """Get detailed info for a single process by PID."""
    try:
        proc = psutil.Process(pid)
        pinfo = proc.as_dict(
            attrs=["pid", "name", "username", "exe", "cwd", "cmdline", "create_time",
                   "status", "ppid", "num_threads", "memory_info", "memory_percent", "nice"]
        )
    except (psutil.NoSuchProcess, psutil.AccessDenied, ValueError) as e:
        return {"error": str(e)}
    try:
        pinfo["cpu_percent"] = round(proc.cpu_percent(interval=0), 1)
    except Exception:
        pinfo["cpu_percent"] = 0
    try:
        mem = pinfo.get("memory_info")
        pinfo["memory_mb"] = round(mem.rss / 1024 / 1024, 1) if mem else 0
    except Exception:
        pinfo["memory_mb"] = 0
    try:
        create_time = pinfo.get("create_time")
        if create_time:
            diff = int(time.time() - create_time)
            if diff > 86400:
                pinfo["uptime"] = f"{diff // 86400}d {(diff % 86400) // 3600}h"
            else:
                pinfo["uptime"] = f"{diff // 3600}h {(diff % 3600) // 60}m"
        else:
            pinfo["uptime"] = None
    except Exception:
        pinfo["uptime"] = None
    try:
        conns = proc.connections(kind="inet")[:10]
        pinfo["connections"] = [
            {"type": c.type, "local": f"{c.laddr.ip}:{c.laddr.port}" if c.laddr else None,
             "remote": f"{c.raddr.ip}:{c.raddr.port}" if c.raddr else None, "status": c.status}
            for c in conns
        ]
    except (psutil.AccessDenied, Exception):
        pinfo["connections"] = []
    pinfo["cmdline"] = pinfo.get("cmdline") or []
    pinfo["cmdline_str"] = " ".join(pinfo["cmdline"])[:500] if pinfo["cmdline"] else "(none)"
    pinfo["is_root"] = pinfo.get("username") == "root"
    return pinfo


def get_disk_usage():
    """Disk usage per partition."""
    parts = []
    try:
        for p in psutil.disk_partitions(all=False):
            try:
                u = psutil.disk_usage(p.mountpoint)
                parts.append({
                    "device": p.device,
                    "mount": p.mountpoint,
                    "total_gb": round(u.total / (1024**3), 1),
                    "used_gb": round(u.used / (1024**3), 1),
                    "percent": round(u.percent, 1),
                    "fstype": p.fstype,
                })
            except (PermissionError, FileNotFoundError):
                continue
        return {"disks": parts}
    except Exception:
        return {"disks": []}


# ─── System monitoring ───────────────────────────────────────────────────────

def get_system_uptime():
    """System uptime since boot."""
    try:
        boot = psutil.boot_time()
        diff = int(time.time() - boot)
        days = diff // 86400
        hours = (diff % 86400) // 3600
        mins = (diff % 3600) // 60
        if days > 0:
            return f"{days}d {hours}h {mins}m"
        if hours > 0:
            return f"{hours}h {mins}m"
        return f"{mins}m"
    except Exception:
        return None


def get_network_interfaces():
    """Network interfaces with IPs, status, and I/O stats."""
    result = []
    try:
        addrs = psutil.net_if_addrs()
        stats = psutil.net_if_stats()
        io = psutil.net_io_counters(pernic=True)
        for name in addrs:
            if name == "lo":
                continue
            ips = []
            for a in addrs.get(name, []):
                if a.family.name == "AF_INET":
                    ips.append(a.address)
                elif a.family.name == "AF_INET6" and not a.address.startswith("fe80"):
                    ips.append(a.address)
            st = stats.get(name)
            is_up = st.isup if st else False
            i = io.get(name)
            bytes_sent = i.bytes_sent if i else 0
            bytes_recv = i.bytes_recv if i else 0
            result.append({
                "name": name,
                "ips": ips[:5],
                "is_up": is_up,
                "bytes_sent_mb": round(bytes_sent / (1024 ** 2), 2),
                "bytes_recv_mb": round(bytes_recv / (1024 ** 2), 2),
            })
        return {"interfaces": result}
    except Exception:
        return {"interfaces": []}


def get_docker_containers():
    """Docker container status if docker is installed."""
    try:
        r = subprocess.run(
            ["docker", "ps", "-a", "--format", "{{.Names}}|{{.Status}}|{{.Image}}"],
            capture_output=True, text=True, timeout=10
        )
        if r.returncode != 0:
            return {"available": False, "containers": [], "error": "Docker not found"}
        containers = []
        for line in (r.stdout or "").strip().split("\n"):
            if not line.strip():
                continue
            parts = line.split("|", 2)
            name = parts[0].strip() if len(parts) > 0 else "?"
            status = parts[1].strip() if len(parts) > 1 else "unknown"
            image = parts[2].strip() if len(parts) > 2 else ""
            running = "Up" in status
            containers.append({"name": name, "status": status, "image": image, "running": running})
        return {"available": True, "containers": containers[:30]}
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        return {"available": False, "containers": [], "error": "Docker not installed"}


def get_system_temp():
    """CPU/system temperature if available (thermal zone or sensors)."""
    # Try /sys/class/thermal
    for i in range(10):
        path = f"/sys/class/thermal/thermal_zone{i}/temp"
        if os.path.exists(path):
            try:
                with open(path) as f:
                    millideg = int(f.read().strip())
                return round(millideg / 1000, 1)
            except (ValueError, IOError):
                pass
    # Try sensors (lm-sensors)
    try:
        r = subprocess.run(
            ["sensors", "-u"],
            capture_output=True, text=True, timeout=3
        )
        if r.returncode == 0:
            for line in (r.stdout or "").split("\n"):
                if "temp1_input:" in line or "Package id 0:" in line:
                    continue
                m = re.search(r"temp\d+_input:\s*([\d.]+)", line)
                if m:
                    return round(float(m.group(1)), 1)
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        pass
    return None


def get_pending_updates():
    """Count of upgradable packages (Debian/Ubuntu apt)."""
    try:
        r = subprocess.run(
            ["apt", "list", "--upgradable"],
            capture_output=True, text=True, timeout=15,
            env={**os.environ, "DEBIAN_FRONTEND": "noninteractive"}
        )
        # apt outputs list to stdout; count lines that look like package entries (contain /)
        lines = [l for l in (r.stdout or "").split("\n") if "/" in l and "Listing" not in l]
        return len(lines)
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception):
        return None


# ─── API Routes ──────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "timestamp": datetime.now().isoformat()})


@app.route("/api/metrics", methods=["GET"])
def metrics():
    cpu = psutil.cpu_percent(interval=0.5)
    mem = psutil.virtual_memory()
    disk = psutil.disk_io_counters()
    net = psutil.net_io_counters()
    swap = psutil.swap_memory()
    load = os.getloadavg()

    return jsonify({
        "metrics": [
            {"label": "CPU Usage", "value": round(cpu, 1), "max": 100, "unit": "%"},
            {"label": "Memory", "value": round(mem.used / (1024**3), 1), "max": round(mem.total / (1024**3), 1), "unit": "GB"},
            {"label": "Disk I/O", "value": round((disk.read_bytes + disk.write_bytes) / (1024**2) if disk else 0, 1), "max": 1000, "unit": "MB"},
            {"label": "Network", "value": round((net.bytes_sent + net.bytes_recv) / (1024**2), 1), "max": 10000, "unit": "MB"},
            {"label": "Swap", "value": round(swap.used / (1024**3), 1), "max": round(swap.total / (1024**3), 1) if swap.total > 0 else 1, "unit": "GB"},
            {"label": "Load Avg", "value": round(load[0], 2), "max": psutil.cpu_count() * 2, "unit": ""},
        ],
        "timestamp": datetime.now().isoformat(),
    })


@app.route("/api/logs/auth", methods=["GET"])
def auth_logs():
    logs = read_log_file(LOG_FILES["auth"])
    return jsonify({"logs": logs, "source": "auth"})


@app.route("/api/logs/syslog", methods=["GET"])
def syslog_logs():
    logs = read_log_file(LOG_FILES["syslog"])
    return jsonify({"logs": logs, "source": "syslog"})


@app.route("/api/logs/firewall", methods=["GET"])
def firewall_logs():
    fw = read_log_file(LOG_FILES["firewall"])
    f2b = read_log_file(LOG_FILES["fail2ban"])
    combined = sorted(fw + f2b, key=lambda x: x["timestamp"], reverse=True)
    return jsonify({"logs": combined[:LOG_LINES], "source": "firewall"})


@app.route("/api/services", methods=["GET"])
def services():
    results = []
    for svc in SERVICES_TO_MONITOR:
        status = get_service_status(svc)
        if status:
            results.append(status)
    return jsonify({"services": results})


@app.route("/api/alerts", methods=["GET"])
def alerts():
    auth = read_log_file(LOG_FILES["auth"], lines=200)
    sys = read_log_file(LOG_FILES["syslog"], lines=200)
    alert_list = generate_security_alerts(auth, sys)
    return jsonify({"alerts": alert_list})


@app.route("/api/firewall", methods=["GET"])
def firewall_rules():
    return jsonify(get_ufw_rules())


@app.route("/api/firewall/block", methods=["POST"])
def block_ip():
    data = request.get_json() or {}
    ip = (data.get("ip") or request.form.get("ip") or "").strip()
    if not ip:
        return jsonify({"success": False, "error": "IP required"}), 400
    ok, err = run_ufw_command(allow=False, ip=ip)
    if ok:
        return jsonify({"success": True, "message": f"Blocked {ip}"})
    return jsonify({"success": False, "error": err}), 500


@app.route("/api/firewall/allow", methods=["POST"])
def allow_ip():
    data = request.get_json() or {}
    ip = (data.get("ip") or request.form.get("ip") or "").strip()
    if not ip:
        return jsonify({"success": False, "error": "IP required"}), 400
    ok, err = run_ufw_command(allow=True, ip=ip)
    if ok:
        return jsonify({"success": True, "message": f"Allowed {ip}"})
    return jsonify({"success": False, "error": err}), 500


@app.route("/api/firewall/unblock", methods=["POST"])
def unblock_ip():
    data = request.get_json() or {}
    rule_num = (data.get("rule_num") or request.form.get("rule_num") or "").strip()
    ip = (data.get("ip") or request.form.get("ip") or "").strip()
    ok, err = False, "rule_num or ip required"
    if rule_num:
        ok, err = run_ufw_delete_rule(rule_num, by_ip=False)
    elif ip:
        ok, err = run_ufw_delete_rule(ip, by_ip=True)
    else:
        return jsonify({"success": False, "error": err}), 400
    if ok:
        return jsonify({"success": True, "message": "Rule removed"})
    return jsonify({"success": False, "error": err}), 500


@app.route("/api/databases", methods=["GET"])
def databases():
    return jsonify({"databases": get_database_status()})


@app.route("/api/pm2", methods=["GET"])
def pm2_list():
    return jsonify(get_pm2_processes())


@app.route("/api/malware", methods=["GET"])
def malware_status():
    return jsonify(get_malware_status())


@app.route("/api/compliance", methods=["GET"])
def compliance():
    return jsonify({"checks": get_compliance_checks()})


@app.route("/api/efficiency", methods=["GET"])
def efficiency():
    return jsonify({"hints": get_efficiency_hints()})


@app.route("/api/processes/<int:pid>", methods=["GET"])
def process_detail(pid):
    return jsonify(get_process_detail(pid))


@app.route("/api/processes/root", methods=["GET"])
def root_processes():
    return jsonify(get_root_processes())


@app.route("/api/processes/top", methods=["GET"])
def top_processes():
    return jsonify(get_top_processes())


@app.route("/api/ports", methods=["GET"])
def listening_ports():
    return jsonify(get_listening_ports())


@app.route("/api/disks", methods=["GET"])
def disk_usage():
    return jsonify(get_disk_usage())


@app.route("/api/system", methods=["GET"])
def system_info():
    return jsonify({
        "uptime": get_system_uptime(),
        "networkInterfaces": get_network_interfaces(),
        "docker": get_docker_containers(),
        "systemTemp": get_system_temp(),
        "pendingUpdates": get_pending_updates(),
    })


@app.route("/api/all", methods=["GET", "POST"])
def all_data():
    """Single endpoint that returns everything (reduces HTTP requests). POST accepts credentials for root-only checks."""
    credentials = None
    if request.method == "POST":
        try:
            body = request.get_json(silent=True) or {}
            creds = body.get("credentials", {})
            if creds and any(creds.get(k) for k in ("sudoPassword", "mysqlPassword", "pgPassword", "pm2Users")):
                credentials = {k: creds.get(k) or "" for k in ("sudoUser", "sudoPassword", "mysqlPassword", "pgPassword", "pm2Users")}
        except Exception:
            pass

    cpu = psutil.cpu_percent(interval=0.5)
    mem = psutil.virtual_memory()
    swap = psutil.swap_memory()
    load = os.getloadavg()

    auth = read_log_file(LOG_FILES["auth"])
    sys_l = read_log_file(LOG_FILES["syslog"])
    fw = read_log_file(LOG_FILES["firewall"])
    f2b = read_log_file(LOG_FILES["fail2ban"])
    firewall_combined = sorted(fw + f2b, key=lambda x: x["timestamp"], reverse=True)[:LOG_LINES]

    svc_results = []
    for svc in SERVICES_TO_MONITOR:
        status = get_service_status(svc)
        if status:
            svc_results.append(status)

    auth_full = read_log_file(LOG_FILES["auth"], lines=200)
    sys_full = read_log_file(LOG_FILES["syslog"], lines=200)
    alert_list = generate_security_alerts(auth_full, sys_full)

    return jsonify({
        "metrics": [
            {"label": "CPU Usage", "value": round(cpu, 1), "max": 100, "unit": "%"},
            {"label": "Memory", "value": round(mem.used / (1024**3), 1), "max": round(mem.total / (1024**3), 1), "unit": "GB"},
            {"label": "Swap", "value": round(swap.used / (1024**3), 1), "max": round(swap.total / (1024**3), 1) if swap.total > 0 else 1, "unit": "GB"},
            {"label": "Load Avg", "value": round(load[0], 2), "max": psutil.cpu_count() * 2, "unit": ""},
        ],
        "authLogs": auth,
        "sysLogs": sys_l,
        "firewallLogs": firewall_combined,
        "services": svc_results,
        "alerts": alert_list,
        "firewall": get_ufw_rules(credentials),
        "databases": get_database_status(credentials),
        "pm2": get_pm2_processes(credentials),
        "malware": get_malware_status(),
        "compliance": {"checks": get_compliance_checks()},
        "efficiency": {"hints": get_efficiency_hints()},
        "rootProcesses": get_root_processes(limit=30),
        "topProcesses": get_top_processes(limit=15),
        "listeningPorts": get_listening_ports(limit=25),
        "disks": get_disk_usage(),
        "uptime": get_system_uptime(),
        "networkInterfaces": get_network_interfaces(),
        "docker": get_docker_containers(),
        "systemTemp": get_system_temp(),
        "pendingUpdates": get_pending_updates(),
        "activeSshSessions": get_active_ssh_sessions(credentials),
        "lastLogins": get_last_logins(credentials),
        "timestamp": datetime.now().isoformat(),
        "hostname": os.uname().nodename,
    })


# ─── Main ────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Linux Monitor Agent")
    parser.add_argument("--port", type=int, default=5000, help="Port to listen on")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Host to bind to")
    args = parser.parse_args()

    print(f"""
╔══════════════════════════════════════════════╗
║       Linux Monitor Agent v1.0              ║
║  Collecting real Linux security data...      ║
║  API: http://{args.host}:{args.port}/api/all          ║
╚══════════════════════════════════════════════╝
    """)
    app.run(host=args.host, port=args.port, debug=False)
