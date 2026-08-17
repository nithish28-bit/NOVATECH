from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field
from models.telemetry import TelemetrySnapshot
from models.diagnostic import DiagnosticResult

class WifiStandard(str, Enum):
    WIFI_4 = "Wi-Fi 4"
    WIFI_5 = "Wi-Fi 5"
    WIFI_6 = "Wi-Fi 6"
    WIFI_6E = "Wi-Fi 6E"
    WIFI_7 = "Wi-Fi 7"

class Band(str, Enum):
    BAND_2_4GHZ = "2.4GHz"
    BAND_5GHZ = "5GHz"
    BAND_6GHZ = "6GHz"

class ChannelWidth(str, Enum):
    WIDTH_20MHZ = "20MHz"
    WIDTH_40MHZ = "40MHz"
    WIDTH_80MHZ = "80MHz"
    WIDTH_160MHZ = "160MHz"
    WIDTH_320MHZ = "320MHz"

class DeviceCapabilities(BaseModel):
    wifi_standard: WifiStandard
    supported_bands: List[Band]
    channel_width: ChannelWidth
    spatial_streams: int = Field(default=1, ge=1, le=8)
    mimo: str = Field(default="1x1 SISO")
    theoretical_phy_rate: float = Field(..., description="Theoretical PHY rate in Mbps")

class CurrentConnection(BaseModel):
    active_band: Band
    channel: int
    channel_width: ChannelWidth
    link_rate: float
    frequency_mhz: float

class Device(BaseModel):
    mac: str = Field(..., description="MAC address of the device")
    hostname: str = Field(..., description="Hostname or friendly name")
    manufacturer: str = Field(..., description="Manufacturer name")
    model: str = Field(..., description="Device model")
    device_type: str = Field(..., description="Device category/type (Smartphone, Laptop, IoT, etc.)")
    capabilities: DeviceCapabilities
    current_connection: CurrentConnection
    telemetry: Optional[TelemetrySnapshot] = None
    diagnostic: Optional[DiagnosticResult] = None

class BandDistributionSummary(BaseModel):
    band_2_4ghz_count: int
    band_5ghz_count: int
    band_6ghz_count: int

class CapabilityOverviewSummary(BaseModel):
    total_devices: int
    wifi4_count: int
    wifi5_count: int
    wifi6_count: int
    wifi6e_count: int
    wifi7_count: int
    dual_band_capable: int
    tri_band_capable: int
    active_on_optimal_band: int
