from typing import List
from fastapi import APIRouter, HTTPException, Path, status
from models.diagnostic import DiagnosticResult
from engines.diagnostic_engine import DiagnosticEngine
from routes.telemetry import telemetry_service

router = APIRouter(prefix="/api/diagnostics", tags=["Diagnostics"])


@router.get("/live", response_model=List[DiagnosticResult], summary="Get live diagnostics for all clients")
def diagnose_all_live():
    """
    Run automated diagnostics on all connected clients using real live telemetry.
    Classifies issues into OPTIMAL, HARDWARE_LIMITED, LEGACY_CLIENT, BAND_MISMATCH,
    FAR_DISTANCE, ATTENUATED_SIGNAL, or CHANNEL_CONGESTION.
    """
    snap = telemetry_service.get_live_telemetry()
    results: List[DiagnosticResult] = []

    for client in snap.clients:
        diag = DiagnosticEngine.diagnose_client(client, snap.radios)
        results.append(diag)

    return results


@router.get("/live/{mac}", response_model=DiagnosticResult, summary="Get live diagnostic for single client")
def diagnose_single_live(mac: str = Path(..., description="Client MAC address")):
    """Run automated live diagnostic for a single client by MAC address."""
    clean_mac = mac.upper().replace("-", ":")
    snap = telemetry_service.get_live_telemetry()

    target_client = None
    for c in snap.clients:
        if c.mac == clean_mac:
            target_client = c
            break

    if not target_client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Client '{mac}' not found in active live telemetry."
        )

    return DiagnosticEngine.diagnose_client(target_client, snap.radios)
