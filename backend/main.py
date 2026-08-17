import json
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from models.device import Device, DeviceCapabilities, CurrentConnection, WifiStandard, Band, ChannelWidth
from engines.telemetry_collector import TelemetryCollector
from engines.diagnostic_engine import DiagnosticEngine
from routes.devices import router as devices_router, DEVICES_STORE
from routes.telemetry import router as telemetry_router, TELEMETRY_COLLECTOR
from routes.diagnostics import router as diagnostics_router

def load_initial_sample_devices():
    """Load realistic sample connected devices from local JSON data."""
    json_path = os.path.join(os.path.dirname(__file__), "data", "sample_devices.json")
    if not os.path.exists(json_path):
        print(f"Warning: sample_devices.json not found at {json_path}")
        return

    with open(json_path, "r", encoding="utf-8") as f:
        raw_list = json.load(f)

    for item in raw_list:
        mac = item["mac"].upper().replace("-", ":")
        caps_dict = item["capabilities"]
        conn_dict = item["current_connection"]

        capabilities = DeviceCapabilities(
            wifi_standard=WifiStandard(caps_dict["wifi_standard"]),
            supported_bands=[Band(b) for b in caps_dict["supported_bands"]],
            channel_width=ChannelWidth(caps_dict["channel_width"]),
            spatial_streams=caps_dict["spatial_streams"],
            mimo=caps_dict["mimo"],
            theoretical_phy_rate=float(caps_dict["theoretical_phy_rate"])
        )

        current_connection = CurrentConnection(
            active_band=Band(conn_dict["active_band"]),
            channel=int(conn_dict["channel"]),
            channel_width=ChannelWidth(conn_dict["channel_width"]),
            link_rate=float(conn_dict["link_rate"]),
            frequency_mhz=float(conn_dict["frequency_mhz"])
        )

        device = Device(
            mac=mac,
            hostname=item["hostname"],
            manufacturer=item["manufacturer"],
            model=item["model"],
            device_type=item["device_type"],
            capabilities=capabilities,
            current_connection=current_connection
        )

        # Generate initial telemetry & diagnostic
        band_str = str(current_connection.active_band.value)
        telemetry = TELEMETRY_COLLECTOR.get_telemetry(mac, band_str)
        device.telemetry = telemetry
        device.diagnostic = DiagnosticEngine.diagnose_device(device, telemetry)

        DEVICES_STORE[mac] = device

    print(f"Successfully initialized {len(DEVICES_STORE)} connected devices.")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize sample devices
    load_initial_sample_devices()
    yield
    # Shutdown logic if any
    DEVICES_STORE.clear()

app = FastAPI(
    title="Wi-Fi Band Analyzer API",
    description="Backend API for device discovery, Wi-Fi capability profiling, telemetry collection, RF analysis, and automated diagnostics.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Configuration for React Frontend compatibility (http://localhost:3000)
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(devices_router)
app.include_router(telemetry_router)
app.include_router(diagnostics_router)

# Custom Error Handlers for structured JSON response format
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": str(exc),
            "path": str(request.url)
        }
    )

@app.get("/", summary="Root Health Check")
def root_endpoint():
    return {
        "service": "Wi-Fi Band Analyzer API",
        "status": "operational",
        "docs": "/docs",
        "devices_connected": len(DEVICES_STORE)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
