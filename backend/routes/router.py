from typing import List
from fastapi import APIRouter, HTTPException, status
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from services.router_service import RouterService

router = APIRouter(prefix="/api/router", tags=["Router"])

# Shared service instance initialized in main.py
router_service = RouterService()


def get_router_service() -> RouterService:
    return router_service


@router.get("/status", response_model=RouterStatus, summary="Get live router status")
async def get_router_status():
    """Return real router connection status, firmware, uptime, and adapter method."""
    return await router_service.get_status()


@router.get("/config", response_model=RouterConfig, summary="Get router configuration")
async def get_router_config():
    """Return sanitized router configuration (never returns credentials)."""
    return await router_service.get_router_config()


@router.get("/radios", response_model=List[RadioTelemetry], summary="Get live router radio metrics")
async def get_router_radios():
    """Return real radio statistics exposed by authorized router."""
    return await router_service.get_radios()


@router.get("/clients", response_model=List[ClientTelemetry], summary="Get connected Wi-Fi clients")
async def get_router_clients():
    """Return connected Wi-Fi clients obtained from authorized router."""
    return await router_service.get_clients()
