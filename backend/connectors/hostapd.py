import logging
import os
import socket
from datetime import datetime
from typing import Dict, List, Optional
from connectors.base import RouterConnector
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric

logger = logging.getLogger("wifi_analyzer.connectors.hostapd")


class HostapdConnector(RouterConnector):
    """
    Hostapd Control Interface Connector (Unix Domain Socket).
    Queries hostapd control socket (`hostapd_cli` protocol) for Linux-based APs.
    Obtains associated stations, signal levels, rates, spatial streams, and radio stats.
    Normalizes data into standard Pydantic models.
    """

    def __init__(self, socket_path: Optional[str] = None):
        super().__init__(connection_method="hostapd")
        self.socket_path = socket_path or os.getenv("HOSTAPD_SOCKET", "/var/run/hostapd/wlan0")
        self.enabled = os.getenv("HOSTAPD_ENABLED", "false").lower() == "true"
        self._local_socket_path = f"/tmp/wifi_analyzer_hostapd_{os.getpid()}.sock"

    async def connect(self) -> bool:
        """Check availability of Unix domain socket for hostapd."""
        if not self.enabled:
            logger.info("hostapd connector disabled.")
            self._is_connected = False
            return False

        if not os.path.exists(self.socket_path):
            logger.warning(f"hostapd socket not found at {self.socket_path}")
            self._is_connected = False
            return False

        try:
            # Send PING command to hostapd socket
            response = self._send_command("PING")
            if response and "PONG" in response:
                self._is_connected = True
                logger.info(f"Successfully connected to hostapd socket at {self.socket_path}")
                return True
            else:
                logger.warning(f"hostapd socket did not respond with PONG to PING request.")
                self._is_connected = False
                return False
        except Exception as e:
            logger.warning(f"Failed to connect to hostapd socket: {e}")
            self._is_connected = False
            return False

    async def disconnect(self) -> None:
        """Cleanup hostapd connector."""
        self._is_connected = False
        if os.path.exists(self._local_socket_path):
            try:
                os.remove(self._local_socket_path)
            except Exception:
                pass
        logger.info("Disconnected hostapd connector.")

    def _send_command(self, cmd: str) -> Optional[str]:
        """Send raw text command to Unix domain socket and receive response."""
        if not os.path.exists(self.socket_path):
            return None

        client_sock = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
        try:
            # Bind local socket if not bound
            if not os.path.exists(self._local_socket_path):
                client_sock.bind(self._local_socket_path)
            client_sock.settimeout(2.0)
            client_sock.connect(self.socket_path)
            client_sock.send(cmd.encode("utf-8"))
            data = client_sock.recv(4096)
            return data.decode("utf-8", errors="ignore")
        except Exception as e:
            logger.debug(f"hostapd socket command '{cmd}' error: {e}")
            return None
        finally:
            client_sock.close()

    async def get_status(self) -> RouterStatus:
        """Query hostapd STATUS command for radio status and MAC address."""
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

        resp = self._send_command("STATUS")
        status_dict: Dict[str, str] = {}
        if resp:
            for line in resp.splitlines():
                if "=" in line:
                    k, v = line.split("=", 1)
                    status_dict[k.strip()] = v.strip()

        return RouterStatus(
            connected=True,
            source="live",
            router_name=status_dict.get("ssid", "hostapd AP"),
            manufacturer="Linux hostapd",
            model=status_dict.get("bssid", "Linux AP"),
            firmware=status_dict.get("state", "OK"),
            uptime=int(status_dict.get("uptime", 0)) if status_dict.get("uptime", "").isdigit() else None,
            connection_method=self.connection_method,
            last_update=now_iso
        )

    async def get_radios(self) -> List[RadioTelemetry]:
        """Query hostapd STATUS to extract radio information."""
        if not self._is_connected:
            return []

        resp = self._send_command("STATUS")
        if not resp:
            return []

        status_dict: Dict[str, str] = {}
        for line in resp.splitlines():
            if "=" in line:
                k, v = line.split("=", 1)
                status_dict[k.strip()] = v.strip()

        channel = int(status_dict["channel"]) if status_dict.get("channel", "").isdigit() else None
        band = "5GHz" if channel and channel > 14 else "2.4GHz"

        return [RadioTelemetry(
            radio_id=status_dict.get("interface", "wlan0"),
            band=band,
            channel=channel,
            phy_mode=status_dict.get("ieee80211n") and "802.11n" or "802.11ac/ax",
            client_count=int(status_dict.get("num_sta", 0)) if status_dict.get("num_sta", "").isdigit() else None,
            timestamp=datetime.utcnow().isoformat() + "Z"
        )]

    async def get_clients(self) -> List[ClientTelemetry]:
        """
        Iterate associated stations using hostapd STA-FIRST and STA-NEXT commands.
        Parses signal (RSSI), tx_rate, rx_rate, connection time, connected channel.
        """
        if not self._is_connected:
            return []

        clients: List[ClientTelemetry] = []
        now_iso = datetime.utcnow().isoformat() + "Z"

        # Get station list
        resp = self._send_command("STA-FIRST")
        while resp and "addr=" in resp:
            lines = resp.splitlines()
            sta_data: Dict[str, str] = {}
            sta_mac = ""
            for line in lines:
                if "=" in line:
                    k, v = line.split("=", 1)
                    sta_data[k.strip()] = v.strip()
                    if k.strip() == "addr":
                        sta_mac = v.strip().upper().replace("-", ":")

            if sta_mac:
                rssi = float(sta_data["signal"]) if "signal" in sta_data and sta_data["signal"].replace("-", "").isdigit() else None
                tx_rate = float(sta_data["tx_rate_info"].split()[0]) if "tx_rate_info" in sta_data and sta_data["tx_rate_info"].split() else None
                rx_rate = float(sta_data["rx_rate_info"].split()[0]) if "rx_rate_info" in sta_data and sta_data["rx_rate_info"].split() else None
                conn_time = int(sta_data["connected_time"]) if "connected_time" in sta_data and sta_data["connected_time"].isdigit() else None

                clients.append(ClientTelemetry(
                    mac=sta_mac,
                    rssi=rssi,
                    tx_rate=tx_rate,
                    rx_rate=rx_rate,
                    link_rate=tx_rate or rx_rate,
                    connection_time=conn_time,
                    timestamp=now_iso
                ))

            # Fetch next station
            resp = self._send_command(f"STA-NEXT {sta_mac}")

        return clients

    async def get_channels(self) -> List[ChannelMetric]:
        """Fetch channel info from hostapd status."""
        if not self._is_connected:
            return []

        status_resp = self._send_command("STATUS")
        if not status_resp:
            return []

        channel = None
        for line in status_resp.splitlines():
            if line.startswith("channel="):
                channel = int(line.split("=")[1])

        if channel:
            band = "5GHz" if channel > 14 else "2.4GHz"
            return [ChannelMetric(
                band=band,
                channel=channel,
                available=True
            )]
        return []

    async def get_router_config(self) -> RouterConfig:
        """Return hostapd configuration metadata."""
        return RouterConfig(
            router_host=os.getenv("ROUTER_HOST", ""),
            router_api_url=os.getenv("ROUTER_API_URL", ""),
            snmp_enabled=os.getenv("SNMP_ENABLED", "false").lower() == "true",
            snmp_host=os.getenv("SNMP_HOST", ""),
            snmp_port=int(os.getenv("SNMP_PORT", "161")),
            snmp_version=os.getenv("SNMP_VERSION", "2c"),
            hostapd_enabled=self.enabled,
            hostapd_socket=self.socket_path,
            telemetry_interval=int(os.getenv("TELEMETRY_INTERVAL", "2")),
            active_connector=self.connection_method
        )
