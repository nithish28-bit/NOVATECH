import logging
import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Load environment variables from .env file (override=True ensures .env changes are picked up)
load_dotenv(override=True)

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("wifi_analyzer.main")

from routes.router import router as router_endpoints, router_service
from routes.telemetry import router as telemetry_endpoints, telemetry_service
from routes.clients import router as clients_endpoints
from routes.channels import router as channels_endpoints
from routes.diagnostics import router as diagnostics_endpoints


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan Context Manager.
    - Startup: Initialize connection & start background polling loop.
    - Shutdown: Stop polling loop & disconnect gracefully.
    """
    logger.info("Initializing Live Wi-Fi Router Telemetry Engine...")
    await telemetry_service.start_polling()
    yield
    logger.info("Shutting down Telemetry Engine...")
    await telemetry_service.stop_polling()


app = FastAPI(
    title="Wi-Fi Band Analyzer — Live Router Telemetry Engine",
    description=(
        "Production backend service for collecting real-time Wi-Fi radio, channel, client, "
        "and RF telemetry from authorized real Wi-Fi routers and access points."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS Middleware
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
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
app.include_router(router_endpoints)
app.include_router(telemetry_endpoints)
app.include_router(clients_endpoints)
app.include_router(channels_endpoints)
app.include_router(diagnostics_endpoints)


# -------------------------------------------------------------
# Real-Time WebSocket Endpoint
# -------------------------------------------------------------
@app.websocket("/ws/telemetry")
async def websocket_telemetry_endpoint(websocket: WebSocket):
    """
    Real-Time WebSocket stream for live router telemetry updates.
    Periodically receives normalized Pydantic telemetry updates.
    """
    await telemetry_service.register_websocket(websocket)
    try:
        while True:
            # Keep connection alive & handle client messages if any
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        telemetry_service.unregister_websocket(websocket)
    except Exception as e:
        logger.debug(f"WebSocket client error: {e}")
        telemetry_service.unregister_websocket(websocket)


# -------------------------------------------------------------
# Standardized Error Exception Handlers
# -------------------------------------------------------------
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    code_map = {
        400: "INVALID_REQUEST",
        401: "ROUTER_AUTH_FAILED",
        403: "ROUTER_ACCESS_FORBIDDEN",
        404: "NOT_FOUND",
        503: "ROUTER_UNAVAILABLE",
        504: "ROUTER_TIMEOUT",
    }
    error_code = code_map.get(exc.status_code, "ERROR")

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": exc.detail or "An error occurred."
            }
        }
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception at {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": str(exc)
            }
        }
    )


@app.get("/", summary="Root Engine Health Check")
async def root_endpoint():
    status_obj = await router_service.get_status()
    telemetry = telemetry_service.get_live_telemetry()

    return {
        "service": "Wi-Fi Band Analyzer — Live Router Telemetry Engine",
        "status": telemetry.status,
        "router_connected": status_obj.connected,
        "connection_method": status_obj.connection_method,
        "data_source": "live",
        "docs": "/docs",
        "timestamp": telemetry.timestamp
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
