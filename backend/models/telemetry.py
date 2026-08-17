from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional

class TelemetrySnapshot(BaseModel):
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())
    rssi: float = Field(..., description="Received Signal Strength Indicator in dBm")
    snr: float = Field(..., description="Signal-to-Noise Ratio in dB")
    active_band: str = Field(..., description="Currently active frequency band (2.4GHz, 5GHz, 6GHz)")
    link_rate: float = Field(..., description="Current link rate in Mbps")
    retry_rate: float = Field(..., description="Packet retry rate percentage")
    packet_loss: float = Field(..., description="Packet loss percentage")
    airtime_utilization: float = Field(..., description="Airtime utilization percentage")
    noise_floor: float = Field(default=-90.0, description="Noise floor in dBm")

    class Config:
        json_schema_extra = {
            "example": {
                "timestamp": "2026-08-18T03:15:00",
                "rssi": -68.0,
                "snr": 24.0,
                "active_band": "2.4GHz",
                "link_rate": 72.0,
                "retry_rate": 12.0,
                "packet_loss": 0.5,
                "airtime_utilization": 45.0,
                "noise_floor": -92.0
            }
        }
