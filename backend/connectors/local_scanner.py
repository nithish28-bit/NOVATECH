import asyncio
import logging
import os
import re
import subprocess
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from connectors.base import RouterConnector
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric

logger = logging.getLogger("wifi_analyzer.connectors.local_scanner")


class LocalNetworkScanner(RouterConnector):
    """
    Local Network Scanner Connector.
    Uses OS-level commands (ARP table, netsh wlan, ipconfig) to discover
    connected devices and Wi-Fi connection information.
    Works with ANY network including mobile hotspots where
    no router management API is available.

    This connector only reads information visible to the local machine's OS.
    It does NOT perform unauthorized scanning, vulnerability testing,
    or access any external management interfaces.
    """

    def __init__(self):
        super().__init__(connection_method="local_scanner")
        self._wifi_info: Dict[str, Any] = {}
        self._interface_info: Dict[str, Any] = {}

    async def connect(self) -> bool:
        """Test local Wi-Fi adapter availability."""
        try:
            wifi = await self._get_wifi_interface_info()
            if wifi.get("state") == "connected" or wifi.get("ssid"):
                self._is_connected = True
                self._wifi_info = wifi
                logger.info(
                    f"LocalNetworkScanner connected — Wi-Fi SSID: {wifi.get('ssid')}, "
                    f"BSSID: {wifi.get('bssid')}, Channel: {wifi.get('channel')}"
                )
                return True
            else:
                logger.warning("Wi-Fi adapter is not connected to any network.")
                self._is_connected = False
                return False
        except Exception as e:
            logger.error(f"LocalNetworkScanner connect error: {e}")
            self._is_connected = False
            return False

    async def disconnect(self) -> None:
        """Disconnect the local scanner."""
        self._is_connected = False
        self._wifi_info = {}
        logger.info("LocalNetworkScanner disconnected.")

    # ------------------------------------------------------------------
    # OS Command Helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _run_cmd(cmd: str, timeout: float = 10.0) -> str:
        """Execute a local OS command and return stdout."""
        try:
            result = subprocess.run(
                cmd, shell=True, capture_output=True, text=True,
                timeout=timeout, encoding="utf-8", errors="replace"
            )
            return result.stdout or ""
        except subprocess.TimeoutExpired:
            logger.warning(f"Command timed out: {cmd}")
            return ""
        except Exception as e:
            logger.warning(f"Command failed: {cmd} — {e}")
            return ""

    # ------------------------------------------------------------------
    # Wi-Fi Interface Info (netsh wlan show interfaces)
    # ------------------------------------------------------------------

    async def _get_wifi_interface_info(self) -> Dict[str, Any]:
        """Parse 'netsh wlan show interfaces' for active Wi-Fi connection details."""
        raw = await asyncio.to_thread(self._run_cmd, "netsh wlan show interfaces")
        info: Dict[str, Any] = {}

        field_map = {
            "State": "state",
            "SSID": "ssid",
            "BSSID": "bssid",
            "Network type": "network_type",
            "Radio type": "radio_type",
            "Authentication": "authentication",
            "Cipher": "cipher",
            "Channel": "channel",
            "Receive rate (Mbps)": "rx_rate",
            "Transmit rate (Mbps)": "tx_rate",
            "Signal": "signal",
            "Band": "band",
            "Physical address": "mac",
            "Description": "adapter_name",
        }

        for line in raw.splitlines():
            line = line.strip()
            for key, attr in field_map.items():
                if line.lower().startswith(key.lower()):
                    parts = line.split(":", 1)
                    if len(parts) == 2:
                        val = parts[1].strip()
                        info[attr] = val

        # Normalize
        if "channel" in info:
            try:
                info["channel"] = int(info["channel"])
            except (ValueError, TypeError):
                pass

        for rate_key in ("rx_rate", "tx_rate"):
            if rate_key in info:
                try:
                    info[rate_key] = float(info[rate_key])
                except (ValueError, TypeError):
                    pass

        if "signal" in info:
            try:
                info["signal_percent"] = int(info["signal"].replace("%", ""))
                # Convert signal percentage to approximate RSSI:
                # 100% ≈ -30 dBm, 0% ≈ -90 dBm
                info["rssi_dbm"] = round(-30 - (100 - info["signal_percent"]) * 0.6, 1)
            except (ValueError, TypeError):
                pass

        # Normalize band
        band_raw = info.get("band", "")
        radio_raw = info.get("radio_type", "")
        if "6 GHz" in band_raw or "6 GHz" in radio_raw:
            info["band_normalized"] = "6GHz"
        elif "5 GHz" in band_raw or "802.11a" in radio_raw or "802.11ac" in radio_raw or "802.11ax" in radio_raw:
            info["band_normalized"] = "5GHz"
        else:
            info["band_normalized"] = "2.4GHz"

        # Determine PHY mode from radio_type
        if "802.11be" in radio_raw:
            info["phy_mode"] = "802.11be (Wi-Fi 7)"
        elif "802.11ax" in radio_raw:
            info["phy_mode"] = "802.11ax (Wi-Fi 6)"
        elif "802.11ac" in radio_raw:
            info["phy_mode"] = "802.11ac (Wi-Fi 5)"
        elif "802.11n" in radio_raw:
            info["phy_mode"] = "802.11n (Wi-Fi 4)"
        else:
            info["phy_mode"] = radio_raw or None

        self._wifi_info = info
        return info

    # ------------------------------------------------------------------
    # ARP Table Scanning
    # ------------------------------------------------------------------

    async def _get_arp_entries(self) -> List[Dict[str, str]]:
        """Parse the OS ARP table to discover devices on local network."""
        raw = await asyncio.to_thread(self._run_cmd, "arp -a")
        entries: List[Dict[str, str]] = []

        # Match lines like: 192.168.1.1    aa-bb-cc-dd-ee-ff    dynamic
        arp_re = re.compile(
            r"(\d+\.\d+\.\d+\.\d+)\s+([\da-fA-F]{2}[:-][\da-fA-F]{2}[:-][\da-fA-F]{2}[:-]"
            r"[\da-fA-F]{2}[:-][\da-fA-F]{2}[:-][\da-fA-F]{2})\s+(\w+)"
        )

        for line in raw.splitlines():
            m = arp_re.search(line.strip())
            if m:
                ip, mac_raw, entry_type = m.group(1), m.group(2), m.group(3)
                mac = mac_raw.upper().replace("-", ":")
                # Skip broadcast and multicast MACs
                if mac.startswith("FF:FF:FF") or mac.startswith("01:00:5E") or mac.startswith("33:33:"):
                    continue
                entries.append({"ip": ip, "mac": mac, "type": entry_type})

        return entries

    # ------------------------------------------------------------------
    # Gateway / Interface Info
    # ------------------------------------------------------------------

    async def _get_gateway_info(self) -> Dict[str, str]:
        """Get default gateway IP and local IP from ipconfig."""
        raw = await asyncio.to_thread(self._run_cmd, "ipconfig")
        info: Dict[str, str] = {}

        current_adapter = ""
        for line in raw.splitlines():
            line_stripped = line.strip()
            if line and not line[0].isspace() and ":" in line:
                current_adapter = line_stripped
            elif "IPv4 Address" in line_stripped:
                parts = line_stripped.split(":", 1)
                if len(parts) == 2:
                    info["local_ip"] = parts[1].strip()
            elif "Default Gateway" in line_stripped:
                parts = line_stripped.split(":", 1)
                if len(parts) == 2:
                    gw = parts[1].strip()
                    # Filter IPv4 only
                    if re.match(r"\d+\.\d+\.\d+\.\d+", gw):
                        info["gateway"] = gw

        return info

    # ------------------------------------------------------------------
    # Hostname Resolution
    # ------------------------------------------------------------------

    async def _resolve_hostname(self, ip: str) -> Optional[str]:
        """Attempt NetBIOS/DNS hostname resolution."""
        try:
            raw = await asyncio.to_thread(
                self._run_cmd, f"nbtstat -A {ip}", timeout=3.0
            )
            for line in raw.splitlines():
                parts = line.split()
                if len(parts) >= 3 and "<00>" in parts[1] and "UNIQUE" in line:
                    return parts[0].strip()
        except Exception:
            pass

        try:
            import socket
            hostname, _, _ = await asyncio.to_thread(socket.gethostbyaddr, ip)
            return hostname
        except Exception:
            pass

        return None

    # ------------------------------------------------------------------
    # OUI Manufacturer Lookup
    # ------------------------------------------------------------------

    @staticmethod
    def _lookup_manufacturer(mac: str) -> str:
        """Simple OUI prefix manufacturer lookup."""
        oui_db = {
            "00:1A:2B": "Apple Inc.",
            "A4:B1:C2": "Apple Inc.",
            "AC:DE:48": "Apple Inc.",
            "F8:FF:C2": "Apple Inc.",
            "D0:D2:B0": "Apple Inc.",
            "3C:06:30": "Apple Inc.",
            "FC:E9:98": "Apple Inc.",
            "88:66:A5": "Apple Inc.",
            "C8:69:CD": "Apple Inc.",
            "14:7D:DA": "Apple Inc.",
            "A0:78:17": "Apple Inc.",
            "C0:25:E9": "Samsung Electronics",
            "D4:F5:A6": "Samsung Electronics",
            "8C:F5:A3": "Samsung Electronics",
            "50:77:05": "Samsung Electronics",
            "C4:73:1E": "Samsung Electronics",
            "E6:A7:B8": "Google LLC",
            "3C:28:6D": "Google LLC",
            "54:60:09": "Google LLC",
            "F4:F5:E8": "Google LLC",
            "B8:27:EB": "Raspberry Pi",
            "DC:A6:32": "Raspberry Pi",
            "E4:5F:01": "Raspberry Pi",
            "A4:E5:7C": "Philips (Signify)",
            "44:39:C4": "Hewlett-Packard",
            "10:60:4B": "Hewlett-Packard",
            "00:50:56": "VMware",
            "02:42:AC": "Docker Container",
            "BA:09:C4": "Xiaomi",
            "64:CE:D1": "Xiaomi",
            "34:CE:00": "Xiaomi",
            "78:11:DC": "Xiaomi",
            "9C:99:A0": "Xiaomi",
            "28:6C:07": "Xiaomi",
            "F8:A4:5F": "Xiaomi",
            "58:44:98": "Xiaomi",
            "1C:BF:CE": "Xiaomi",
            "84:F7:03": "OnePlus",
            "94:65:2D": "OnePlus",
            "C0:EE:FB": "OnePlus",
            "30:5A:3A": "Dell Technologies",
            "00:14:22": "Dell Technologies",
            "78:2B:CB": "Dell Technologies",
            "F0:4D:A2": "Dell Technologies",
            "A4:4C:C8": "Intel Corporation",
            "00:1E:65": "Intel Corporation",
            "7C:B0:C2": "Intel Corporation",
            "8C:8D:28": "Intel Corporation",
            "00:0C:29": "VMware",
            "D8:3A:DD": "Raspberry Pi",
            "F0:B4:29": "Realtek Semiconductor",
            "48:5D:60": "Realtek Semiconductor",
            "00:E0:4C": "Realtek Semiconductor",
            "EC:08:6B": "TP-Link",
            "50:C7:BF": "TP-Link",
            "C0:06:C3": "TP-Link",
            "14:EB:B6": "TP-Link",
            "B0:BE:76": "TP-Link",
            "1C:3B:F3": "TP-Link/Mediatek",
            "20:A6:CD": "OPPO",
            "A4:3B:FA": "OPPO",
            "D0:16:B4": "OPPO/Realme",
            "60:AB:67": "Vivo",
            "72:FE:D2": "Vivo",
            "A0:CC:2B": "Vivo",
            "98:6D:35": "Vivo",
            "BC:59:8F": "Vivo",
            "88:D7:F6": "ASUS",
            "2C:56:DC": "ASUS",
            "40:B0:76": "ASUS",
            "04:D4:C4": "ASUS",
            "34:97:F6": "ASUS",
        }
        prefix = mac[:8].upper()
        return oui_db.get(prefix, "Unknown")

    # ------------------------------------------------------------------
    # Connector Interface Implementation
    # ------------------------------------------------------------------

    async def get_status(self) -> RouterStatus:
        """Return connection status based on local Wi-Fi interface."""
        now_iso = datetime.utcnow().isoformat() + "Z"

        if not self._is_connected:
            return RouterStatus(
                connected=False,
                source="live",
                router_name=None,
                manufacturer=None,
                model=None,
                firmware=None,
                uptime=None,
                connection_method=self.connection_method,
                last_update=now_iso
            )

        wifi = await self._get_wifi_interface_info()
        gw = await self._get_gateway_info()

        return RouterStatus(
            connected=True,
            source="live",
            router_name=wifi.get("ssid", "Local Wi-Fi Network"),
            manufacturer="Local Network Scanner",
            model=wifi.get("bssid", "Scanned via OS"),
            firmware=wifi.get("phy_mode", "N/A"),
            uptime=None,
            connection_method=self.connection_method,
            last_update=now_iso
        )

    async def get_radios(self) -> List[RadioTelemetry]:
        """Build radio telemetry from local Wi-Fi interface data."""
        wifi = await self._get_wifi_interface_info()

        if not wifi.get("ssid"):
            return []

        channel = wifi.get("channel")
        band = wifi.get("band_normalized", "2.4GHz")

        # Derive frequency from channel number
        frequency = None
        if isinstance(channel, int):
            if band == "2.4GHz":
                frequency = 2407.0 + (channel * 5.0) if channel < 14 else 2484.0
            elif band == "5GHz":
                frequency = 5000.0 + (channel * 5.0)
            elif band == "6GHz":
                frequency = 5950.0 + (channel * 5.0)

        now_iso = datetime.utcnow().isoformat() + "Z"
        return [RadioTelemetry(
            radio_id="local_wlan",
            band=band,
            frequency=frequency,
            channel=channel if isinstance(channel, int) else None,
            channel_width=None,  # netsh doesn't reliably expose channel width
            noise_floor=None,
            channel_utilization=None,
            interference_level=None,
            tx_power=None,
            phy_mode=wifi.get("phy_mode"),
            client_count=None,
            tx_bytes=None,
            rx_bytes=None,
            tx_packets=None,
            rx_packets=None,
            retries=None,
            errors=None,
            timestamp=now_iso
        )]

    async def get_clients(self) -> List[ClientTelemetry]:
        """
        Discover devices on the local network via ARP table.
        Enriches with hostname resolution and OUI manufacturer lookup.
        """
        arp_entries = await self._get_arp_entries()
        wifi = self._wifi_info
        gw_info = await self._get_gateway_info()
        local_ip = gw_info.get("local_ip", "")

        now_iso = datetime.utcnow().isoformat() + "Z"
        clients: List[ClientTelemetry] = []

        # Build clients from ARP entries
        for entry in arp_entries:
            ip = entry["ip"]
            mac = entry["mac"]

            # Skip our own IP
            if ip == local_ip:
                continue

            manufacturer = self._lookup_manufacturer(mac)
            manufacturer = manufacturer if manufacturer != "Unknown" else None

            # Try hostname resolution (non-blocking, with timeout)
            hostname = None
            try:
                hostname = await asyncio.wait_for(
                    self._resolve_hostname(ip), timeout=2.0
                )
            except asyncio.TimeoutError:
                pass

            if hostname:
                hostname = hostname.strip()
            if not hostname:
                hostname = f"device-{ip.split('.')[-1]}"

            # Determine if this is the gateway (hotspot device)
            is_gateway = (ip == gw_info.get("gateway"))
            if is_gateway:
                hostname = f"{wifi.get('ssid', 'Gateway')} (Hotspot)"

            clients.append(ClientTelemetry(
                mac=mac,
                hostname=hostname,
                manufacturer=manufacturer if manufacturer != "Unknown" else None,
                band=wifi.get("band_normalized"),
                channel=wifi.get("channel") if isinstance(wifi.get("channel"), int) else None,
                rssi=wifi.get("rssi_dbm") if is_gateway else None,
                snr=None,
                tx_rate=wifi.get("tx_rate") if is_gateway else None,
                rx_rate=wifi.get("rx_rate") if is_gateway else None,
                link_rate=wifi.get("tx_rate") if is_gateway else None,
                retry_rate=None,
                packet_loss=None,
                connection_time=None,
                signal_quality=wifi.get("signal_percent") if is_gateway else None,
                spatial_streams=None,
                timestamp=now_iso
            ))

        # Also add this laptop as a client entry
        local_mac = wifi.get("mac", "").upper().replace("-", ":")
        if local_mac:
            local_hostname = (await asyncio.to_thread(self._run_cmd, "hostname")).strip() or "This Laptop"
            local_mfg = self._lookup_manufacturer(local_mac)
            clients.append(ClientTelemetry(
                mac=local_mac,
                hostname=local_hostname,
                manufacturer=local_mfg if local_mfg != "Unknown" else None,
                band=wifi.get("band_normalized"),
                channel=wifi.get("channel") if isinstance(wifi.get("channel"), int) else None,
                rssi=wifi.get("rssi_dbm"),
                snr=None,
                tx_rate=wifi.get("tx_rate"),
                rx_rate=wifi.get("rx_rate"),
                link_rate=wifi.get("tx_rate"),
                retry_rate=None,
                packet_loss=None,
                connection_time=None,
                signal_quality=wifi.get("signal_percent"),
                spatial_streams=None,
                timestamp=now_iso
            ))

        return clients

    async def get_channels(self) -> List[ChannelMetric]:
        """Get available channels from 'netsh wlan show networks mode=bssid'."""
        raw = await asyncio.to_thread(
            self._run_cmd, "netsh wlan show networks mode=bssid"
        )

        channels_seen: Dict[int, Dict[str, Any]] = {}

        current_ssid = ""
        current_signal = None
        for line in raw.splitlines():
            line = line.strip()
            if line.startswith("SSID") and "BSSID" not in line:
                parts = line.split(":", 1)
                if len(parts) == 2:
                    current_ssid = parts[1].strip()

            elif "Signal" in line:
                parts = line.split(":", 1)
                if len(parts) == 2:
                    try:
                        current_signal = int(parts[1].strip().replace("%", ""))
                    except ValueError:
                        current_signal = None

            elif "Channel" in line and "channel" not in line.lower().split(":")[0].lower().replace("channel", ""):
                parts = line.split(":", 1)
                if len(parts) == 2:
                    try:
                        ch = int(parts[1].strip())
                        if ch not in channels_seen:
                            band = "5GHz" if ch > 14 else "2.4GHz"
                            freq = (5000.0 + ch * 5.0) if ch > 14 else (2407.0 + ch * 5.0)
                            channels_seen[ch] = {
                                "channel": ch,
                                "band": band,
                                "frequency": freq,
                                "networks_count": 0,
                                "best_signal": 0
                            }
                        channels_seen[ch]["networks_count"] += 1
                        if current_signal and current_signal > channels_seen[ch]["best_signal"]:
                            channels_seen[ch]["best_signal"] = current_signal
                    except ValueError:
                        pass

        metrics: List[ChannelMetric] = []
        for ch, data in sorted(channels_seen.items()):
            # Rough utilization estimate based on number of visible networks
            est_utilization = min(95.0, data["networks_count"] * 15.0)

            metrics.append(ChannelMetric(
                band=data["band"],
                channel=data["channel"],
                frequency=data["frequency"],
                channel_width=None,
                utilization=round(est_utilization, 1),
                noise_floor=None,
                interference_level=None,
                available=True,
                dfs_required=False,
                dfs_status=None,
                score=None
            ))

        return metrics

    async def get_router_config(self) -> RouterConfig:
        """Return scanner-mode config."""
        return RouterConfig(
            router_host="localhost",
            router_api_url="local_scanner",
            snmp_enabled=False,
            hostapd_enabled=False,
            telemetry_interval=int(os.getenv("TELEMETRY_INTERVAL", "2")),
            active_connector=self.connection_method
        )
