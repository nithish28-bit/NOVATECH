from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class RouterStatus(BaseModel):
    connected: bool = Field(..., description="Whether router connection is established")
    source: str = Field(default="live", description="Data source indicator, must be 'live' for real router data")
    router_name: Optional[str] = Field(default=None, description="Router/AP hostname or display name")
    manufacturer: Optional[str] = Field(default=None, description="Router manufacturer")
    model: Optional[str] = Field(default=None, description="Router model number")
    firmware: Optional[str] = Field(default=None, description="Firmware version")
    uptime: Optional[int] = Field(default=None, description="Router uptime in seconds")
    connection_method: str = Field(..., description="Connector method used (e.g. router_api, snmp, hostapd)")
    last_update: Optional[str] = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")

    class Config:
        json_schema_extra = {
            "example": {
                "connected": True,
                "source": "live",
                "router_name": "Office Router",
                "manufacturer": "Example",
                "model": "AP-AX6000",
                "firmware": "1.4.2",
                "uptime": 86400,
                "connection_method": "router_api",
                "last_update": "2026-08-26T11:20:00Z"
            }
        }


class RouterConfig(BaseModel):
    router_host: Optional[str] = None
    router_api_url: Optional[str] = None
    snmp_enabled: bool = False
    snmp_host: Optional[str] = None
    snmp_port: int = 161
    snmp_version: str = "2c"
    hostapd_enabled: bool = False
    hostapd_socket: Optional[str] = None
    telemetry_interval: int = 2
    active_connector: str = "router_api"
