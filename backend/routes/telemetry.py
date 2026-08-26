from typing import List, Optional
from fastapi import APIRouter, HTTPException, Path, Query, status
from models.telemetry import LiveTelemetry
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from services.telemetry_service import TelemetryService
from routes.router import router_service

router = APIRouter(prefix="/api/telemetry", tags=["Telemetry"])

# Global telemetry service reference initialized in main.py
telemetry_service = TelemetryService(router_service)


def get_telemetry_service() -> TelemetryService:
    return telemetry_service


@router.get("/live", response_model=LiveTelemetry, summary="Get full live telemetry snapshot")
def get_live_telemetry():
    """
    Return all current live router telemetry (router status, radio metrics, connected clients).
    Includes source="live", data_age, and status ("fresh", "stale", "offline").
    """
    return telemetry_service.get_live_telemetry()


@router.get("/live/radios", response_model=List[RadioTelemetry], summary="Get live radio metrics")
def get_live_radios():
    """Return current radio metrics from the authorized router."""
    snap = telemetry_service.get_live_telemetry()
    return snap.radios


@router.get("/live/clients", response_model=List[ClientTelemetry], summary="Get live client metrics")
def get_live_clients():
    """Return current connected client metrics from the authorized router."""
    snap = telemetry_service.get_live_telemetry()
    return snap.clients


@router.get("/live/client/{mac}", response_model=ClientTelemetry, summary="Get live telemetry for single client")
def get_single_client_telemetry(mac: str = Path(..., description="Client MAC address")):
    """Return live telemetry for one connected client by MAC address."""
    clean_mac = mac.upper().replace("-", ":")
    snap = telemetry_service.get_live_telemetry()
    for c in snap.clients:
        if c.mac == clean_mac:
            return c

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Client with MAC address '{mac}' not found in active live telemetry."
    )


@router.get("/history", summary="Get in-memory telemetry history")
def get_telemetry_history(
    mac: Optional[str] = Query(None, description="Filter history by client MAC address"),
    band: Optional[str] = Query(None, description="Filter history by Wi-Fi band (2.4GHz, 5GHz, 6GHz)"),
    minutes: Optional[int] = Query(5, ge=1, le=60, description="History duration window in minutes")
):
    """
    Return timestamped historical telemetry measurements stored in the in-memory buffer.
    """
    return telemetry_service.get_history(mac=mac, band=band, minutes=minutes)
