from typing import List
from fastapi import APIRouter, HTTPException, Path, status
from models.client import ClientTelemetry
from routes.telemetry import telemetry_service

router = APIRouter(prefix="/api/clients", tags=["Clients"])


@router.get("/", response_model=List[ClientTelemetry], summary="Get all connected clients")
def get_all_clients():
    """Return all currently connected Wi-Fi clients."""
    snap = telemetry_service.get_live_telemetry()
    return snap.clients


@router.get("/{mac}", response_model=ClientTelemetry, summary="Get client detail")
def get_client_by_mac(mac: str = Path(..., description="Client MAC address")):
    """Return details and telemetry for a specific client by MAC address."""
    clean_mac = mac.upper().replace("-", ":")
    snap = telemetry_service.get_live_telemetry()
    for c in snap.clients:
        if c.mac == clean_mac:
            return c

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Client '{mac}' not found."
    )
