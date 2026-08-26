from typing import Optional
from pydantic import BaseModel, Field


class RadioTelemetry(BaseModel):
    radio_id: Optional[str] = Field(default=None, description="Radio identifier (e.g. wlan0, radio0)")
    band: str = Field(..., description="Wi-Fi band (2.4GHz, 5GHz, 6GHz)")
    frequency: Optional[float] = Field(default=None, description="Radio operating frequency in MHz")
    channel: Optional[int] = Field(default=None, description="Active primary channel number")
    channel_width: Optional[str] = Field(default=None, description="Channel width (20MHz, 40MHz, 80MHz, 160MHz, 320MHz)")
    noise_floor: Optional[float] = Field(default=None, description="Radio noise floor in dBm")
    channel_utilization: Optional[float] = Field(default=None, description="Airtime utilization percentage 0-100%")
    interference_level: Optional[float] = Field(default=None, description="Interference level or non-wifi noise percentage")
    tx_power: Optional[float] = Field(default=None, description="Radio transmit power in dBm")
    phy_mode: Optional[str] = Field(default=None, description="PHY mode e.g. 802.11ax, 802.11ac, 802.11be")
    client_count: Optional[int] = Field(default=None, description="Number of connected clients on this radio")
    tx_bytes: Optional[int] = Field(default=None, description="Total transmitted bytes")
    rx_bytes: Optional[int] = Field(default=None, description="Total received bytes")
    tx_packets: Optional[int] = Field(default=None, description="Total transmitted packets")
    rx_packets: Optional[int] = Field(default=None, description="Total received packets")
    retries: Optional[int] = Field(default=None, description="Transmitted retry count")
    errors: Optional[int] = Field(default=None, description="Radio error count")
    timestamp: Optional[str] = Field(default=None, description="ISO timestamp of radio measurement")
