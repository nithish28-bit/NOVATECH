from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field
from models.router import RouterStatus
from models.radio import RadioTelemetry
from models.client import ClientTelemetry


class MetricValue(BaseModel):
    available: bool = Field(..., description="Whether metric is exposed by configured router")
    value: Optional[Any] = Field(default=None, description="Actual metric value if available")
    reason: Optional[str] = Field(
        default=None,
        description="Explanation if unavailable: Metric is not exposed by the configured router interface."
    )


class TelemetryMeta(BaseModel):
    source: str = Field(default="live", description="Must be 'live' for real router data")
    connection_method: str = Field(..., description="Connector method used (e.g. router_api, snmp, hostapd)")
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")
    data_age: float = Field(default=0.0, description="Age of data in seconds")
    status: str = Field(default="fresh", description="Telemetry status: 'fresh', 'stale', or 'offline'")


class LiveTelemetry(BaseModel):
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")
    source: str = Field(default="live", description="Source indicator ('live')")
    connection_method: str = Field(default="unconfigured", description="Connector used")
    data_age: float = Field(default=0.0, description="Data age in seconds")
    status: str = Field(default="offline", description="Status: 'fresh', 'stale', or 'offline'")
    router: Optional[RouterStatus] = None
    radios: List[RadioTelemetry] = Field(default_factory=list)
    clients: List[ClientTelemetry] = Field(default_factory=list)
    last_successful_update: Optional[str] = None
