from typing import Optional
from pydantic import BaseModel, Field


class ClientTelemetry(BaseModel):
    mac: str = Field(..., description="Client MAC address")
    hostname: Optional[str] = Field(default=None, description="Host name reported by router/DHCP")
    manufacturer: Optional[str] = Field(default=None, description="OUI resolved manufacturer")
    band: Optional[str] = Field(default=None, description="Connected Wi-Fi band (2.4GHz, 5GHz, 6GHz)")
    channel: Optional[int] = Field(default=None, description="Connected channel number")
    rssi: Optional[float] = Field(default=None, description="Received signal strength indicator in dBm")
    snr: Optional[float] = Field(default=None, description="Signal-to-noise ratio in dB")
    tx_rate: Optional[float] = Field(default=None, description="TX PHY rate in Mbps")
    rx_rate: Optional[float] = Field(default=None, description="RX PHY rate in Mbps")
    link_rate: Optional[float] = Field(default=None, description="Active link rate in Mbps")
    retry_rate: Optional[float] = Field(default=None, description="Packet retry rate percentage")
    packet_loss: Optional[float] = Field(default=None, description="Packet loss percentage")
    connection_time: Optional[int] = Field(default=None, description="Connection uptime/duration in seconds")
    signal_quality: Optional[float] = Field(default=None, description="Normalized signal quality percentage 0-100%")
    spatial_streams: Optional[int] = Field(default=None, description="Number of spatial streams e.g. 1, 2, 4")
    timestamp: Optional[str] = Field(default=None, description="ISO timestamp of client measurement")
