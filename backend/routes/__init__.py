from routes.router import router as router_endpoints
from routes.telemetry import router as telemetry_endpoints
from routes.clients import router as clients_endpoints
from routes.channels import router as channels_endpoints
from routes.diagnostics import router as diagnostics_endpoints

__all__ = [
    "router_endpoints",
    "telemetry_endpoints",
    "clients_endpoints",
    "channels_endpoints",
    "diagnostics_endpoints",
]
