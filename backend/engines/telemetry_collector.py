import random
from datetime import datetime
from typing import Dict, List, Optional
from models.telemetry import TelemetrySnapshot

# Baseline signal profiles per device MAC to maintain realistic distinct characteristics
DEVICE_BASELINES: Dict[str, Dict[str, float]] = {
    "00:1A:2B:3C:4D:5E": {  # MacBook Pro (Near router, 5GHz)
        "rssi": -55.0, "snr": 32.0, "active_band": "5GHz", "link_rate": 1200.0,
        "retry_rate": 1.2, "packet_loss": 0.1, "airtime_utilization": 18.0, "noise_floor": -87.0
    },
    "A4:B1:C2:D3:E4:F5": {  # iPhone 15 Pro (Band Mismatch: on 2.4GHz despite 5/6GHz capability)
        "rssi": -68.0, "snr": 24.0, "active_band": "2.4GHz", "link_rate": 72.0,
        "retry_rate": 12.0, "packet_loss": 0.5, "airtime_utilization": 45.0, "noise_floor": -92.0
    },
    "A4:E5:7C:88:99:AA": {  # Living Room Bulb (Legacy Wi-Fi 4, 2.4GHz)
        "rssi": -45.0, "snr": 40.0, "active_band": "2.4GHz", "link_rate": 72.0,
        "retry_rate": 2.5, "packet_loss": 0.0, "airtime_utilization": 5.0, "noise_floor": -85.0
    },
    "C0:25:E9:12:34:56": {  # Kids Tablet (Weak signal / Far distance)
        "rssi": -78.0, "snr": 12.0, "active_band": "5GHz", "link_rate": 86.0,
        "retry_rate": 24.5, "packet_loss": 3.2, "airtime_utilization": 60.0, "noise_floor": -90.0
    },
    "B8:27:EB:AA:BB:CC": {  # Android TV (Channel congestion)
        "rssi": -65.0, "snr": 18.0, "active_band": "5GHz", "link_rate": 433.0,
        "retry_rate": 8.4, "packet_loss": 0.8, "airtime_utilization": 72.0, "noise_floor": -83.0
    },
    "D4:F5:A6:B7:C8:D9": {  # Samsung S24 Ultra (Wi-Fi 7, 6GHz optimal)
        "rssi": -42.0, "snr": 48.0, "active_band": "6GHz", "link_rate": 2880.0,
        "retry_rate": 0.4, "packet_loss": 0.0, "airtime_utilization": 8.0, "noise_floor": -90.0
    },
    "E6:A7:B8:C9:D0:E1": {  # Pixel 8 Pro (Optimal 5GHz)
        "rssi": -58.0, "snr": 30.0, "active_band": "5GHz", "link_rate": 960.0,
        "retry_rate": 1.8, "packet_loss": 0.1, "airtime_utilization": 22.0, "noise_floor": -88.0
    },
    "F2:A3:B4:C5:D6:E7": {  # iPad Air M2 (Band mismatch)
        "rssi": -62.0, "snr": 28.0, "active_band": "2.4GHz", "link_rate": 144.0,
        "retry_rate": 9.2, "packet_loss": 0.3, "airtime_utilization": 38.0, "noise_floor": -90.0
    },
    "G8:H9:I0:J1:K2:L3": {  # Nest Thermostat (Legacy Wi-Fi 4)
        "rssi": -52.0, "snr": 35.0, "active_band": "2.4GHz", "link_rate": 65.0,
        "retry_rate": 3.1, "packet_loss": 0.0, "airtime_utilization": 8.0, "noise_floor": -87.0
    },
    "M4:N5:O6:P7:Q8:R9": {  # HP LaserJet Pro (Legacy printer)
        "rssi": -71.0, "snr": 16.0, "active_band": "2.4GHz", "link_rate": 54.0,
        "retry_rate": 6.8, "packet_loss": 0.2, "airtime_utilization": 32.0, "noise_floor": -87.0
    },
    "S0:T1:U2:V3:W4:X5": {  # Ring Doorbell (Attenuated signal behind exterior wall)
        "rssi": -74.0, "snr": 14.0, "active_band": "5GHz", "link_rate": 173.0,
        "retry_rate": 18.2, "packet_loss": 2.1, "airtime_utilization": 55.0, "noise_floor": -88.0
    },
    "Y6:Z7:A8:B9:C0:D1": {  # Gaming Desktop (6GHz Optimal)
        "rssi": -38.0, "snr": 52.0, "active_band": "6GHz", "link_rate": 2400.0,
        "retry_rate": 0.6, "packet_loss": 0.0, "airtime_utilization": 12.0, "noise_floor": -90.0
    }
}

class TelemetryCollector:
    """
    Telemetry Collector abstraction.
    In prototype mode: generates realistic simulated telemetry per device.
    In production mode: can poll Router SNMP, Router REST API, or hostapd socket.
    """
    def __init__(self):
        self._store: Dict[str, TelemetrySnapshot] = {}

    def _generate_simulated_snapshot(self, mac: str, active_band_default: str = "2.4GHz") -> TelemetrySnapshot:
        base = DEVICE_BASELINES.get(mac, {
            "rssi": -65.0, "snr": 25.0, "active_band": active_band_default,
            "link_rate": 144.0, "retry_rate": 5.0, "packet_loss": 0.2,
            "airtime_utilization": 25.0, "noise_floor": -90.0
        })

        # Add small realistic fluctuations (jitter)
        rssi_jitter = random.uniform(-2.0, 2.0)
        snr_jitter = random.uniform(-1.5, 1.5)
        retry_jitter = random.uniform(-1.0, 1.0)
        airtime_jitter = random.uniform(-3.0, 3.0)
        pl_jitter = random.uniform(-0.1, 0.1)

        sim_rssi = round(max(-95.0, min(-30.0, base["rssi"] + rssi_jitter)), 1)
        sim_noise = round(base["noise_floor"], 1)
        sim_snr = round(max(5.0, min(60.0, sim_rssi - sim_noise + snr_jitter)), 1)
        sim_retry = round(max(0.1, min(50.0, base["retry_rate"] + retry_jitter)), 1)
        sim_pl = round(max(0.0, min(10.0, base["packet_loss"] + pl_jitter)), 2)
        sim_airtime = round(max(1.0, min(95.0, base["airtime_utilization"] + airtime_jitter)), 1)
        sim_rate = base["link_rate"]

        return TelemetrySnapshot(
            timestamp=datetime.now().isoformat(),
            rssi=sim_rssi,
            snr=sim_snr,
            active_band=base["active_band"],
            link_rate=sim_rate,
            retry_rate=sim_retry,
            packet_loss=sim_pl,
            airtime_utilization=sim_airtime,
            noise_floor=sim_noise
        )

    def get_telemetry(self, mac: str, active_band: str = "2.4GHz") -> TelemetrySnapshot:
        """Get or generate current telemetry for device."""
        if mac not in self._store:
            self._store[mac] = self._generate_simulated_snapshot(mac, active_band)
        return self._store[mac]

    def refresh_all(self, mac_list: List[str]) -> Dict[str, TelemetrySnapshot]:
        """Regenerate simulated telemetry for all devices."""
        for mac in mac_list:
            existing_band = self._store[mac].active_band if mac in self._store else "2.4GHz"
            self._store[mac] = self._generate_simulated_snapshot(mac, existing_band)
        return self._store

    def poll_snmp_router(self, router_ip: str, community: str = "public"):
        """Production extension point for Router SNMP polling."""
        raise NotImplementedError("SNMP integration available in production mode.")

    def poll_hostapd_socket(self, socket_path: str):
        """Production extension point for hostapd control interface."""
        raise NotImplementedError("hostapd integration available in production mode.")
