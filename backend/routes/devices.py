from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, Path
from models.device import Device, BandDistributionSummary, CapabilityOverviewSummary

router = APIRouter(prefix="/api/devices", tags=["Devices"])

# Global device store reference (initialized in main.py)
DEVICES_STORE: Dict[str, Device] = {}

def get_devices_store() -> Dict[str, Device]:
    return DEVICES_STORE

@router.get("/", response_model=List[Device], summary="Get all connected devices")
def get_all_devices():
    """Returns list of all connected Wi-Fi devices with capabilities, connection info, telemetry, and diagnostics."""
    return list(DEVICES_STORE.values())

@router.get("/summary/band-distribution", response_model=BandDistributionSummary, summary="Get device band distribution summary")
def get_band_distribution():
    """Returns count of devices currently connected to 2.4 GHz, 5 GHz, and 6 GHz bands."""
    c_24 = 0
    c_50 = 0
    c_60 = 0

    for dev in DEVICES_STORE.values():
        band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
        if "2.4" in band_str:
            c_24 += 1
        elif "5" in band_str:
            c_50 += 1
        elif "6" in band_str:
            c_60 += 1

    return BandDistributionSummary(
        band_2_4ghz_count=c_24,
        band_5ghz_count=c_50,
        band_6ghz_count=c_60
    )

@router.get("/summary/capability-overview", response_model=CapabilityOverviewSummary, summary="Get Wi-Fi capabilities overview")
def get_capability_overview():
    """Compares device supported capabilities with active connections."""
    devices = list(DEVICES_STORE.values())
    total = len(devices)

    wifi4 = 0
    wifi5 = 0
    wifi6 = 0
    wifi6e = 0
    wifi7 = 0
    dual_band = 0
    tri_band = 0
    optimal_band = 0

    for dev in devices:
        std_str = str(dev.capabilities.wifi_standard.value if hasattr(dev.capabilities.wifi_standard, 'value') else dev.capabilities.wifi_standard)
        if std_str == "Wi-Fi 4":
            wifi4 += 1
        elif std_str == "Wi-Fi 5":
            wifi5 += 1
        elif std_str == "Wi-Fi 6":
            wifi6 += 1
        elif std_str == "Wi-Fi 6E":
            wifi6e += 1
        elif std_str == "Wi-Fi 7":
            wifi7 += 1

        supported = [str(b.value if hasattr(b, 'value') else b) for b in dev.capabilities.supported_bands]
        if len(supported) == 2:
            dual_band += 1
        elif len(supported) >= 3:
            tri_band += 1

        active = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
        
        # Check if on best supported band
        if "6GHz" in supported and "6GHz" in active:
            optimal_band += 1
        elif "5GHz" in supported and "5GHz" in active:
            optimal_band += 1
        elif "2.4GHz" in supported and len(supported) == 1:
            optimal_band += 1

    return CapabilityOverviewSummary(
        total_devices=total,
        wifi4_count=wifi4,
        wifi5_count=wifi5,
        wifi6_count=wifi6,
        wifi6e_count=wifi6e,
        wifi7_count=wifi7,
        dual_band_capable=dual_band,
        tri_band_capable=tri_band,
        active_on_optimal_band=optimal_band
    )

@router.get("/{mac}", response_model=Device, summary="Get single device detail")
def get_device_by_mac(mac: str = Path(..., description="Device MAC address")):
    """Returns complete information for a single device by MAC address."""
    clean_mac = mac.upper().replace("-", ":")
    if clean_mac not in DEVICES_STORE:
        raise HTTPException(status_code=404, detail=f"Device with MAC address '{mac}' not found.")
    return DEVICES_STORE[clean_mac]
