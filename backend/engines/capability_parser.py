from typing import Dict, Any, List, Optional
from models.device import WifiStandard, Band, ChannelWidth, DeviceCapabilities
from engines.fingerprint_db import FingerprintDB

class CapabilityParser:
    @staticmethod
    def channel_to_band(channel: int) -> Band:
        """Derive frequency band from Wi-Fi channel number."""
        if 1 <= channel <= 14:
            return Band.BAND_2_4GHZ
        elif 32 <= channel <= 177:
            return Band.BAND_5GHZ
        elif channel >= 1 and channel <= 233 and channel not in range(1, 15):
            # In 6GHz, channels go from 1 to 233 in steps of 4
            # Usually 6GHz channels start above 15, or are passed with band indicator
            return Band.BAND_6GHZ
        return Band.BAND_2_4GHZ

    @staticmethod
    def channel_to_frequency_mhz(channel: int, band: Band) -> float:
        """Calculate center frequency in MHz for a given channel and band."""
        if band == Band.BAND_2_4GHZ:
            if channel == 14:
                return 2484.0
            return 2407.0 + (channel * 5.0)
        elif band == Band.BAND_5GHZ:
            return 5000.0 + (channel * 5.0)
        elif band == Band.BAND_6GHZ:
            return 5950.0 + (channel * 5.0)
        return 2437.0

    @staticmethod
    def calculate_theoretical_max_phy(
        wifi_standard: WifiStandard,
        spatial_streams: int,
        channel_width: ChannelWidth
    ) -> float:
        """
        Calculate theoretical maximum PHY rate (Mbps) based on standard, streams, and width.
        Base rates per 20MHz single stream:
        Wi-Fi 4: 72 Mbps
        Wi-Fi 5: 87 Mbps
        Wi-Fi 6 / 6E: 143 Mbps
        Wi-Fi 7: 180 Mbps
        """
        width_multiplier_map = {
            ChannelWidth.WIDTH_20MHZ: 1.0,
            ChannelWidth.WIDTH_40MHZ: 2.0,
            ChannelWidth.WIDTH_80MHZ: 4.0,
            ChannelWidth.WIDTH_160MHZ: 8.0,
            ChannelWidth.WIDTH_320MHZ: 16.0,
        }
        
        base_rate_map = {
            WifiStandard.WIFI_4: 72.0,
            WifiStandard.WIFI_5: 87.0,
            WifiStandard.WIFI_6: 143.0,
            WifiStandard.WIFI_6E: 143.0,
            WifiStandard.WIFI_7: 180.0,
        }
        
        base = base_rate_map.get(wifi_standard, 72.0)
        mult = width_multiplier_map.get(channel_width, 1.0)
        return round(base * spatial_streams * mult)

    @classmethod
    def parse_ie_bytes(cls, ie_hex_data: str) -> Optional[DeviceCapabilities]:
        """
        Stub for parsing raw 802.11 Information Element bytes (HT Capabilities, VHT Capabilities, HE Capabilities, EHT Capabilities).
        Production implementation would parse beacon/probe response IEs here.
        """
        # Production IE parser placeholder
        if not ie_hex_data:
            return None
        return None

    @classmethod
    def resolve_capabilities(
        cls,
        raw_cap_dict: Optional[Dict[str, Any]] = None,
        device_type: str = "Unknown",
        model: str = "Unknown",
        mac: str = ""
    ) -> DeviceCapabilities:
        """
        Resolves device capabilities using parsed dict or fallback to FingerprintDB.
        """
        if raw_cap_dict and "wifi_standard" in raw_cap_dict:
            std = WifiStandard(raw_cap_dict["wifi_standard"])
            bands = [Band(b) for b in raw_cap_dict.get("supported_bands", ["2.4GHz"])]
            width = ChannelWidth(raw_cap_dict.get("channel_width", "20MHz"))
            streams = int(raw_cap_dict.get("spatial_streams", 1))
            mimo = raw_cap_dict.get("mimo", f"{streams}x{streams} MIMO")
            phy_rate = float(raw_cap_dict.get("theoretical_phy_rate", cls.calculate_theoretical_max_phy(std, streams, width)))
            
            return DeviceCapabilities(
                wifi_standard=std,
                supported_bands=bands,
                channel_width=width,
                spatial_streams=streams,
                mimo=mimo,
                theoretical_phy_rate=phy_rate
            )

        # Fallback to Fingerprint Database
        profile = FingerprintDB.get_fallback_profile(device_type, model)
        std = WifiStandard(profile["wifi_standard"])
        bands = [Band(b) for b in profile["supported_bands"]]
        width = ChannelWidth(profile["channel_width"])
        streams = profile["spatial_streams"]
        mimo = profile["mimo"]
        phy_rate = profile["theoretical_phy_rate"]

        return DeviceCapabilities(
            wifi_standard=std,
            supported_bands=bands,
            channel_width=width,
            spatial_streams=streams,
            mimo=mimo,
            theoretical_phy_rate=phy_rate
        )
