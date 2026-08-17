from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, Path
from models.diagnostic import DiagnosticResult, HealthOverviewSummary, RFCalculationInput, RFCalculationResult, Severity
from engines.diagnostic_engine import DiagnosticEngine
from engines.rf_models import RFModels

router = APIRouter(prefix="/api/diagnostics", tags=["Diagnostics"])

@router.get("/", response_model=List[DiagnosticResult], summary="Diagnose all connected devices")
def diagnose_all_devices():
    """Diagnose all connected devices and return list of diagnostic results."""
    from routes.devices import DEVICES_STORE
    from routes.telemetry import TELEMETRY_COLLECTOR

    results: List[DiagnosticResult] = []
    for mac, dev in DEVICES_STORE.items():
        band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
        t = TELEMETRY_COLLECTOR.get_telemetry(mac, band_str)
        dev.telemetry = t
        diag = DiagnosticEngine.diagnose_device(dev, t)
        dev.diagnostic = diag
        results.append(diag)
    return results

@router.get("/summary/health-overview", response_model=HealthOverviewSummary, summary="Get network health overview summary")
def get_health_overview():
    """Return average health score, total connected devices, critical issues, warnings, and healthy count."""
    from routes.devices import DEVICES_STORE
    from routes.telemetry import TELEMETRY_COLLECTOR

    devices = list(DEVICES_STORE.values())
    total = len(devices)

    if total == 0:
        return HealthOverviewSummary(
            average_health_score=0.0,
            total_connected_devices=0,
            critical_issues=0,
            warnings=0,
            healthy_devices=0
        )

    scores: List[int] = []
    critical_count = 0
    warning_count = 0
    healthy_count = 0

    for dev in devices:
        band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
        t = TELEMETRY_COLLECTOR.get_telemetry(dev.mac, band_str)
        dev.telemetry = t
        diag = DiagnosticEngine.diagnose_device(dev, t)
        dev.diagnostic = diag

        scores.append(diag.health_score)
        if diag.severity == Severity.CRITICAL:
            critical_count += 1
        elif diag.severity == Severity.WARNING:
            warning_count += 1
        else:
            healthy_count += 1

    avg_score = round(sum(scores) / len(scores), 1)

    return HealthOverviewSummary(
        average_health_score=avg_score,
        total_connected_devices=total,
        critical_issues=critical_count,
        warnings=warning_count,
        healthy_devices=healthy_count
    )

@router.get("/{mac}", response_model=DiagnosticResult, summary="Diagnose a specific device")
def diagnose_single_device(mac: str = Path(..., description="Device MAC address")):
    """Run diagnostic analysis on a single device by MAC address."""
    from routes.devices import DEVICES_STORE
    from routes.telemetry import TELEMETRY_COLLECTOR

    clean_mac = mac.upper().replace("-", ":")
    if clean_mac not in DEVICES_STORE:
        raise HTTPException(status_code=404, detail=f"Device with MAC '{mac}' not found.")

    dev = DEVICES_STORE[clean_mac]
    band_str = str(dev.current_connection.active_band.value if hasattr(dev.current_connection.active_band, 'value') else dev.current_connection.active_band)
    t = TELEMETRY_COLLECTOR.get_telemetry(clean_mac, band_str)
    dev.telemetry = t
    diag = DiagnosticEngine.diagnose_device(dev, t)
    dev.diagnostic = diag
    return diag

@router.post("/path-loss-calculator", response_model=RFCalculationResult, summary="RF Path-Loss Calculator")
def calculate_path_loss(input_data: RFCalculationInput):
    """
    Accept distance, frequency, transmit power, and barrier parameters.
    Returns calculated FSPL, indoor log-distance path loss, barrier attenuation, and estimated RSSI.
    """
    if input_data.distance_meters <= 0 or input_data.frequency_mhz <= 0:
        raise HTTPException(status_code=400, detail="Distance and frequency parameters must be greater than zero.")
    return RFModels.calculate_rf(input_data)
