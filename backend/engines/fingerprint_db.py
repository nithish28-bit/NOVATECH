from typing import Dict, Any, Optional

# MAC OUI (Organizationally Unique Identifier) Database
OUI_DATABASE: Dict[str, str] = {
    "00:1A:2B": "Apple Inc.",
    "A4:B1:C2": "Apple Inc.",
    "F2:A3:B4": "Apple Inc.",
    "C0:25:E9": "Samsung Electronics",
    "D4:F5:A6": "Samsung Electronics",
    "E6:A7:B8": "Google LLC",
    "G8:H9:I0": "Google LLC",
    "A4:E5:7C": "Philips Hue",
    "B8:27:EB": "Sony Corporation",
    "M4:N5:O6": "HP Inc.",
    "S0:T1:U2": "Ring (Amazon)",
    "Y6:Z7:A8": "Intel Corporation",
}

# Fallback capability profiles by device type / category
PROFILE_DATABASE: Dict[str, Dict[str, Any]] = {
    "smartphone_flagship": {
        "wifi_standard": "Wi-Fi 7",
        "supported_bands": ["2.4GHz", "5GHz", "6GHz"],
        "channel_width": "320MHz",
        "spatial_streams": 2,
        "mimo": "2x2 MIMO",
        "theoretical_phy_rate": 5764.0
    },
    "smartphone_modern": {
        "wifi_standard": "Wi-Fi 6E",
        "supported_bands": ["2.4GHz", "5GHz", "6GHz"],
        "channel_width": "160MHz",
        "spatial_streams": 2,
        "mimo": "2x2 MIMO",
        "theoretical_phy_rate": 2400.0
    },
    "laptop_premium": {
        "wifi_standard": "Wi-Fi 6E",
        "supported_bands": ["2.4GHz", "5GHz", "6GHz"],
        "channel_width": "160MHz",
        "spatial_streams": 2,
        "mimo": "2x2 MIMO",
        "theoretical_phy_rate": 2400.0
    },
    "tablet_modern": {
        "wifi_standard": "Wi-Fi 5",
        "supported_bands": ["2.4GHz", "5GHz"],
        "channel_width": "80MHz",
        "spatial_streams": 2,
        "mimo": "2x2 MIMO",
        "theoretical_phy_rate": 866.0
    },
    "iot_smart_home": {
        "wifi_standard": "Wi-Fi 4",
        "supported_bands": ["2.4GHz"],
        "channel_width": "20MHz",
        "spatial_streams": 1,
        "mimo": "1x1 SISO",
        "theoretical_phy_rate": 150.0
    },
    "printer": {
        "wifi_standard": "Wi-Fi 4",
        "supported_bands": ["2.4GHz"],
        "channel_width": "20MHz",
        "spatial_streams": 1,
        "mimo": "1x1 SISO",
        "theoretical_phy_rate": 150.0
    },
    "media_streaming": {
        "wifi_standard": "Wi-Fi 5",
        "supported_bands": ["2.4GHz", "5GHz"],
        "channel_width": "80MHz",
        "spatial_streams": 1,
        "mimo": "1x1 SISO",
        "theoretical_phy_rate": 433.0
    }
}

class FingerprintDB:
    @staticmethod
    def lookup_oui(mac: str) -> str:
        """Lookup manufacturer by MAC prefix (first 3 octets)."""
        clean_mac = mac.upper().replace("-", ":")
        prefix = ":".join(clean_mac.split(":")[:3])
        return OUI_DATABASE.get(prefix, "Unknown Manufacturer")

    @staticmethod
    def get_fallback_profile(device_type: str, model_hint: Optional[str] = None) -> Dict[str, Any]:
        """Get fallback Wi-Fi capabilities based on device type and model hint."""
        device_type_lower = device_type.lower()
        model_lower = (model_hint or "").lower()

        if "s24" in model_lower or "wifi 7" in model_lower:
            return PROFILE_DATABASE["smartphone_flagship"]
        elif "laptop" in device_type_lower or "macbook" in model_lower:
            return PROFILE_DATABASE["laptop_premium"]
        elif "smartphone" in device_type_lower or "iphone" in model_lower or "pixel" in model_lower:
            return PROFILE_DATABASE["smartphone_modern"]
        elif "tablet" in device_type_lower or "ipad" in model_lower:
            return PROFILE_DATABASE["tablet_modern"]
        elif "printer" in device_type_lower or "laserjet" in model_lower:
            return PROFILE_DATABASE["printer"]
        elif "tv" in model_lower or "media" in device_type_lower:
            return PROFILE_DATABASE["media_streaming"]
        else:
            return PROFILE_DATABASE["iot_smart_home"]
