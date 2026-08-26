# Wi-Fi Band Analyzer — Live Router Telemetry Engine

Production-grade, asynchronous backend service built with **Python 3.12, FastAPI 0.104.1, Pydantic 2.5.3, and Uvicorn 0.24.0**.

This service connects directly to an **authorized real Wi-Fi router or access point** that you own or administer, obtaining live Wi-Fi radio metrics, channel metrics, client statistics, and RF telemetry.

---

## 1. PURPOSE

The **Live Router Telemetry Engine** collects live data from authorized router management interfaces and exposes it via REST APIs and real-time WebSockets to frontend dashboards.

* **Strict Live Data Rule**: Live telemetry is NEVER fabricated. If a metric is not exposed by the configured router adapter, the system returns explicit `null` / `available: false` states.
* **No Unauthorized Scanning**: Only connects to explicitly configured, authorized management endpoints (REST API, SNMP, or hostapd).

---

## 2. ARCHITECTURE

The application uses a vendor-neutral **Adapter Architecture**:

```
                    FastAPI Application
                             │
                      Router Service
                             │
                      RouterConnector (Abstract)
                             │
       ┌─────────────────────┼─────────────────────┐
       │                     │                     │
       ▼                     ▼                     ▼
 Generic Router         SNMP Connector        hostapd Socket
 REST API Adapter       (SNMP v2c/v3)            Adapter
       │                     │                     │
       └─────────────────────┼─────────────────────┘
                             ▼
                    Normalized Models
                   (Pydantic 2.5.3)
                             │
              ┌──────────────┴──────────────┐
              ▼                             ▼
        REST Endpoints              WebSocket Stream
      (/api/telemetry/*)            (/ws/telemetry)
```

The rest of the application (telemetry service, diagnostic engine, channel analyzer) operates purely on normalized Pydantic models and is completely independent of router vendor specifics.

---

## 3. SUPPORTED TELEMETRY METRICS

Where exposed by the authorized router adapter:

### Radio Metrics
* Wi-Fi band (2.4GHz, 5GHz, 6GHz)
* Operating channel & frequency (MHz)
* Channel width (20MHz, 40MHz, 80MHz, 160MHz, 320MHz)
* Noise floor (dBm) & channel utilization (%)
* Transmit power (dBm) & PHY mode (e.g. 802.11ax, 802.11be)
* Client count, TX/RX bytes, packets, retries, and errors

### Client Metrics
* MAC address, Hostname, Manufacturer (OUI lookup)
* Connected band, channel, RSSI (dBm), SNR (dB)
* TX/RX rate & active link rate (Mbps)
* Retry rate (%) & packet loss (%)
* Connection duration (seconds) & signal quality (%)

### Channel Metrics
* Current channel, utilization (%), noise floor (dBm)
* Channel quality scoring & channel switch recommendation

---

## 4. ROUTER PREREQUISITES

To collect live telemetry, ensure your Wi-Fi router or controller has at least one authorized interface enabled:
1. **REST API**: Router management API (e.g. OpenWrt ubus REST gateway, UniFi Controller API, Mikrotik RouterOS REST API, Asuswrt HTTP API).
2. **SNMP**: SNMP v2c/v3 service enabled on port 161 (read-only community string).
3. **hostapd**: Unix domain socket access to hostapd (e.g., `/var/run/hostapd/wlan0`) on Linux-based APs.

---

## 5. ENVIRONMENT CONFIGURATION

Create `.env` inside `backend/` based on `.env.example`:

```env
# Router REST API Config
ROUTER_HOST=192.168.1.1
ROUTER_API_URL=http://192.168.1.1/api
ROUTER_API_USERNAME=admin
ROUTER_API_PASSWORD=your_password
ROUTER_API_TOKEN=

# SNMP Config
SNMP_ENABLED=false
SNMP_HOST=192.168.1.1
SNMP_PORT=161
SNMP_VERSION=2c
SNMP_COMMUNITY=public

# hostapd Config
HOSTAPD_ENABLED=false
HOSTAPD_SOCKET=/var/run/hostapd/wlan0

# Polling Engine Settings
TELEMETRY_INTERVAL=2
STALE_THRESHOLD_SECONDS=10
HISTORY_MINUTES=5
ACTIVE_CONNECTOR=router_api
```

> [!CAUTION]
> Credentials are loaded strictly from `.env` and are **never** logged or returned through API endpoints.

---

## 6. INSTALLATION & SETUP

### Windows
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### Linux / macOS
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

---

## 7. RUNNING THE BACKEND

Start the backend server using Uvicorn:

```bash
uvicorn main:app --reload --port 8000
```

* **API Documentation (Swagger UI)**: [http://localhost:8000/docs](http://localhost:8000/docs)
* **ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## 8. REST & WEBSOCKET API REFERENCE

### Router Endpoints
* `GET /api/router/status` — Router connection status, firmware, uptime.
* `GET /api/router/config` — Sanitized router configuration.
* `GET /api/router/radios` — Live radio statistics.
* `GET /api/router/clients` — Connected Wi-Fi client metrics.

### Telemetry Endpoints
* `GET /api/telemetry/live` — Complete live telemetry snapshot (`source: "live"`).
* `GET /api/telemetry/live/radios` — Live radio metrics list.
* `GET /api/telemetry/live/clients` — Live connected clients list.
* `GET /api/telemetry/live/client/{mac}` — Telemetry snapshot for single client.
* `GET /api/telemetry/history` — Historical telemetry window (`?mac=...&band=...&minutes=5`).

### Channel Endpoints
* `GET /api/channels/live` — Live channels and noise metrics.
* `GET /api/channels/analyze` — Scored channel report.
* `GET /api/channels/recommendations` — Optimal channel recommendation.

### Live Diagnostics Endpoints
* `GET /api/diagnostics/live` — RF and client performance diagnostic for all clients.
* `GET /api/diagnostics/live/{mac}` — Diagnostic for single client.

### Real-Time WebSocket
* `WS /ws/telemetry` — Real-time telemetry push stream.

---

## 9. LIVE TELEMETRY WORKFLOW

```
 AUTHORIZED WI-FI ROUTER/AP
             │
      Router Connector (REST / SNMP / hostapd)
             │
      Live Telemetry Polling
             │
    Normalize Pydantic Data
             │
      Telemetry Service
             │
      ┌──────┴────────┐
      ▼               ▼
 Radio Analysis   Client Analysis
      │               │
      └──────┬────────┘
             ▼
      Channel Analysis
             │
       Diagnostics & Health Scoring
             │
    REST APIs + WebSocket Broadcast
             │
       React Frontend
```

---

## 10. STALE TELEMETRY & DISCONNECTION HANDLING

* **Fresh Telemetry**: `status: "fresh"`, `data_age < TELEMETRY_INTERVAL * 2`.
* **Stale Telemetry**: If the router fails to respond within `STALE_THRESHOLD_SECONDS` (10s), telemetry is marked `status: "stale"` with `last_successful_update`.
* **Offline Telemetry**: `status: "offline"` when connection cannot be established.
* **Automatic Reconnection**: Automatically initiates exponential backoff reconnection without crashing the FastAPI application.

---

## 11. LIMITATIONS & TROUBLESHOOTING

* **Unsupported Metrics**: If your router hardware does not report certain metrics (such as spatial streams or SNR), those metrics will be `null` with `available: false`.
* **CORS**: Configured by default for `http://localhost:3000`. Adjust in `main.py` if hosting on a custom domain.
