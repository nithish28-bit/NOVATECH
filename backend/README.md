# Wi-Fi Band Analyzer — FastAPI Backend

A high-performance Python 3.12+ / FastAPI backend for real-time Wi-Fi device discovery, capability profiling, simulated/live telemetry collection, RF path-loss analysis, and automated root-cause diagnostics.

---

## Features

- **Device Discovery & Capability Profiling**: Discovers connected Wi-Fi devices, parses 802.11 standards (Wi-Fi 4 through Wi-Fi 7), spatial streams, channel widths, and theoretical maximum PHY rates.
- **Fingerprint Database**: MAC OUI resolution and device-profile fallbacks when raw 802.11 frame IEs are unavailable.
- **Telemetry Collector**: Generates realistic simulated telemetry snapshots (RSSI, SNR, link rate, retry rate, packet loss, airtime utilization, noise floor) per device profile, with support for live router polling (SNMP / hostapd / Router APIs).
- **RF Analysis Engine**: Free-space path loss (FSPL), indoor log-distance path loss, frequency-dependent barrier attenuation (drywall, brick, concrete, metal), and distance estimation.
- **Automated Diagnostic Engine**: Multi-factor scoring and priority decision tree classifying performance into 7 root-cause categories: `OPTIMAL`, `HARDWARE_LIMITED`, `LEGACY_CLIENT`, `BAND_MISMATCH`, `FAR_DISTANCE`, `ATTENUATED_SIGNAL`, `CHANNEL_CONGESTION`.

---

## Quick Start

### 1. Create a Virtual Environment

```bash
# On Linux / macOS / Windows PowerShell
python -m venv venv

# Activate virtual environment:
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1

# Linux / macOS:
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI Server

```bash
uvicorn main:app --reload --port 8000
```

The server will start at `http://localhost:8000`.

---

## API Documentation

Interactive Swagger API documentation is available at:
- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## Available API Endpoints

### Device API (`/api/devices`)
- `GET /api/devices/` — Return all connected devices with full capabilities and diagnostics.
- `GET /api/devices/{mac}` — Return complete detail for a single device.
- `GET /api/devices/summary/band-distribution` — Return device counts on 2.4 GHz, 5 GHz, and 6 GHz.
- `GET /api/devices/summary/capability-overview` — Compare supported device capabilities against active connections.

### Telemetry API (`/api/telemetry`)
- `GET /api/telemetry/` — Return latest telemetry snapshots for all devices.
- `GET /api/telemetry/{mac}` — Return telemetry snapshot for a specific device.
- `POST /api/telemetry/refresh` — Generate new simulated telemetry, update stored data, and recalculate diagnostics.

### Diagnostic API (`/api/diagnostics`)
- `GET /api/diagnostics/` — Run automated diagnostics on all connected devices.
- `GET /api/diagnostics/{mac}` — Run diagnostic analysis on a specific device.
- `GET /api/diagnostics/summary/health-overview` — Return average network health score, device counts, critical issues, and warnings.
- `POST /api/diagnostics/path-loss-calculator` — Accept distance, frequency, and barrier parameters to compute RF path loss and signal estimates.

---

## Simulated Telemetry Behavior

In prototype mode, the backend uses realistic telemetry simulation (`TelemetryCollector`):
- Each device model has a distinct baseline signal profile (e.g. MacBook Pro near router on 5 GHz vs. Kids Tablet far away behind concrete walls).
- Calling `POST /api/telemetry/refresh` injects small realistic fluctuations (jitter) into RSSI, SNR, retry rates, and airtime utilization.
- The Diagnostic Engine dynamically re-evaluates all device health scores and root causes upon telemetry refresh.

---

## Production Router Integration

To switch from simulated telemetry to live production telemetry:
1. Implement the `poll_snmp_router` method in `engines/telemetry_collector.py` to query router MIBs (e.g. IEEE 802.11 MIB or UniFi / OpenWrt API).
2. Or parse `hostapd` control socket events (`hostapd_cli all_sta`) for real-time station RSSI, MCS index, and frame stats.
3. Update `CapabilityParser.parse_ie_bytes` to parse raw 802.11 beacon/probe request Information Elements for 100% exact hardware capabilities.
