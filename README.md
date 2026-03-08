# Linux Monitor

A security monitoring dashboard for Linux servers. Collects system metrics, logs, services, alerts, firewall rules, databases, PM2 processes, and malware status via a lightweight Python agent.

**Free for personal use only.** Not for commercial use without explicit permission.

**Author:** [HM Alvee Hasan](https://hmalveehasan.com)  
**GitHub:** [@hmalvee](https://github.com/hmalvee) · [linux-monitor](https://github.com/hmalvee/linux-monitor)

---

## Quick Start

### 1. Run the Dashboard

```bash
cd linux-monitor
npm install
npm run dev
```

Open **http://localhost:8080** in your browser.

### 2. Run the Python Agent

The agent must run on the Linux server you want to monitor.

```bash
cd linux-monitor

# Create virtual environment (first time only)
python3 -m venv .venv
.venv/bin/pip install -r agent/requirements.txt

# Start the agent
.venv/bin/python3 agent/linux_monitor_agent.py --port 5000
```

### 3. Connect Dashboard to Agent

1. In the dashboard, click the **Settings** (gear) icon in the header.
2. Enter the **Agent URL**:
   - **Same machine:** `http://localhost:5000`
   - **Remote server:** `http://<server-ip>:5000` (e.g. `http://192.168.1.100:5000`)
3. Click **Connect**.

---

## How to Fix "Agent Not Connecting"

### If dashboard and agent are on the **same machine**

1. Start the agent: `.venv/bin/python3 agent/linux_monitor_agent.py --port 5000`
2. Start the dashboard: `npm run dev`
3. In settings, use: `http://localhost:5000`
4. Click Connect.

### If dashboard and agent are on **different machines**

1. **On the server (where you run the agent):**
   - Run: `.venv/bin/python3 agent/linux_monitor_agent.py --port 5000 --host 0.0.0.0`
   - `--host 0.0.0.0` allows connections from other machines.
   - Ensure port 5000 is open: `ufw allow 5000` (if using UFW).

2. **Find the server IP:**
   - Run `hostname -I | awk '{print $1}'` or `ip addr` on the server.

3. **On the machine running the dashboard:**
   - In settings, enter: `http://<server-ip>:5000` (e.g. `http://192.168.1.100:5000`)
   - Click Connect.

4. **Check connectivity:**
   - From the dashboard machine: `curl http://<server-ip>:5000/api/health`
   - If you get `{"status":"ok",...}`, the agent is reachable.

### Common issues

| Problem | Fix |
|---------|-----|
| Agent not starting | Run `pip install -r agent/requirements.txt` in the venv |
| "Connection failed" | Ensure agent is running; try `http://localhost:5000` if on same machine |
| CORS errors | Agent already has CORS enabled; use correct URL without trailing slash |
| Firewall blocking | On server: `ufw allow 5000` and `ufw reload` |
| Wrong URL format | Use `http://` prefix; no trailing `/` (e.g. `http://192.168.1.100:5000`) |

---

## Documentation

- **[API Reference](docs/API.md)** – Endpoints, request/response formats, credentials

---

## Tech Stack

- **Frontend:** Vite, React, TypeScript, Tailwind CSS, shadcn/ui
- **Agent:** Python 3, Flask, psutil

---

## License

Free for personal use only. Not for commercial use without explicit permission.
