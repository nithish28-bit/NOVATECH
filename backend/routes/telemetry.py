from typing import List, Dict
from fastapi import APIRouter, HTTPException, Path
from models.telemetry import TelemetrySnapshot
from engines.telemetry_collector import TelemetryCollector

router = APIRouter(prefix="/api/telemetry", tags=["Telemetry"])

TELEMETRY_COLLECTOR = TelemetryCollector()

def get_telemetry_collector() -> TelemetryCollector:
    return TELEMETRY_COLLECTOR

@router.get("/", response_model=Dict[str, TelemetrySnapshot], summary="Get latest telemetry for all devices")
def get_all_telemetry():
    """Return latest telemetry snapshot for all connected devices."""
    from routes.devices import DEVICES_STORE
    
    result: Dict[str, TelemetrySnapshot] = {}
    for mac, dev in DEVICES_STORE.items():
        band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
        t = TELEMETRY_COLLECTOR.get_telemetry(mac, band_str)
        dev.telemetry = t
        result[mac] = t
    return result

@router.get("/{mac}", response_model=TelemetrySnapshot, summary="Get telemetry for a specific device")
def get_device_telemetry(mac: str = Path(..., description="Device MAC address")):
    """Return latest telemetry for a specific device by MAC address."""
    from routes.devices import DEVICES_STORE
    
    clean_mac = mac.upper().replace("-", ":")
    if clean_mac not in DEVICES_STORE:
        raise HTTPException(status_code=404, detail=f"Device with MAC '{mac}' not found.")

    dev = DEVICES_STORE[clean_mac]
    band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
    t = TELEMETRY_COLLECTOR.get_telemetry(clean_mac, band_str)
    dev.telemetry = t
    return t

@router.post("/refresh", response_model=Dict[str, TelemetrySnapshot], summary="Refresh simulated telemetry")
def refresh_telemetry():
    """
    Generate new simulated telemetry values for all devices, update stored telemetry and recalculate diagnostics.
    Returns refreshed telemetry dictionary.
    """
    from routes.devices import DEVICES_STORE
    from engines.diagnostic_engine import DiagnosticEngine

    mac_list = list(DEVICES_STORE.keys())
    refreshed = TELEMETRY_COLLECTOR.refresh_all(mac_list)

    for mac, dev in DEVICES_STORE.items():
        if mac in refreshed:
            dev.telemetry = refreshed[mac]
            # Recalculate diagnostics
            dev.diagnostic = DiagnosticEngine.diagnose_device(dev, refreshed[mac])

    return refreshed
