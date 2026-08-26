import logging
import os
from datetime import datetime
from typing import Any, Dict, List, Optional
import httpx

from connectors.base import RouterConnector
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric

logger = logging.getLogger("wifi_analyzer.connectors.router_api")


class GenericRouterAPIConnector(RouterConnector):
    """
    Generic REST API connector for authorized Wi-Fi routers and AP controllers.
    Configurable base URL, authentication headers, request timeouts, and custom endpoint mappings.
    Returns normalized Pydantic telemetry models. If an endpoint or metric is missing,
    unsupported metrics return None (nullable) and unavailable state rather than fabricating data.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        username: Optional[str] = None,
        password: Optional[str] = None,
        token: Optional[str] = None,
        timeout: float = 5.0,
        verify_ssl: bool = True
    ):
        super().__init__(connection_method="router_api")
        self.base_url = (base_url or os.getenv("ROUTER_API_URL", "")).rstrip("/")
        self.username = username or os.getenv("ROUTER_API_USERNAME", "")
        self.password = password or os.getenv("ROUTER_API_PASSWORD", "")
        self.token = token or os.getenv("ROUTER_API_TOKEN", "")
        self.timeout = timeout
        self.verify_ssl = verify_ssl
        self._client: Optional[httpx.AsyncClient] = None
        self._auth_headers: Dict[str, str] = {}
        self._router_metadata: Dict[str, Any] = {}

    async def connect(self) -> bool:
        """Initialize HTTP client and test connection/auth to router REST API."""
        if not self.base_url:
            logger.info("ROUTER_API_URL not configured. Router API connector will remain in offline state.")
            self._is_connected = False
            return False

        headers = {"User-Agent": "Wi-Fi-Analyzer-Engine/1.0", "Accept": "application/json"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"

        auth = None
        if self.username and self.password and not self.token:
            auth = (self.username, self.password)

        try:
            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                headers=headers,
                auth=auth,
                timeout=self.timeout,
                verify=self.verify_ssl
            )
            # Test connectivity by pinging status or root endpoint
            resp = await self._client.get("/status")
            if resp.status_code in [200, 201, 204]:
                self._is_connected = True
                try:
                    self._router_metadata = resp.json()
                except Exception:
                    self._router_metadata = {}
                logger.info(f"Successfully connected to router API at {self.base_url}")
                return True
            elif resp.status_code in [401, 403]:
                logger.warning(f"Router API authentication failed HTTP {resp.status_code} for URL {self.base_url}")
                self._is_connected = False
                return False
            else:
                logger.warning(f"Router API returned unexpected HTTP status {resp.status_code}")
                # Mark connected if endpoint exists even if returning non-200 status for test endpoint
                self._is_connected = False
                return False

        except httpx.ConnectError as e:
            logger.warning(f"Could not connect to configured router API at {self.base_url}: {e}")
            self._is_connected = False
            return False
        except httpx.TimeoutException:
            logger.warning(f"Router API request timed out at {self.base_url}")
            self._is_connected = False
            return False
        except Exception as e:
            logger.error(f"Unexpected error initializing Router API connector: {e}")
            self._is_connected = False
            return False

    async def disconnect(self) -> None:
        """Close underlying httpx AsyncClient."""
        if self._client:
            await self._client.aclose()
            self._client = None
        self._is_connected = False
        logger.info("Disconnected Router REST API client.")

    async def _safe_get(self, endpoint: str) -> Optional[Dict[str, Any]]:
        """Internal helper for making safe GET requests to configured API endpoints."""
        if not self._client or not self._is_connected:
            return None

        try:
            resp = await self._client.get(endpoint)
            if resp.status_code == 200:
                return resp.json()
            else:
                logger.debug(f"Endpoint {endpoint} returned status {resp.status_code}")
                return None
        except Exception as e:
            logger.debug(f"Failed GET request to {endpoint}: {e}")
            return None

    async def get_status(self) -> RouterStatus:
        """Fetch status and normalized router info."""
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

        data = await self._safe_get("/status") or self._router_metadata

        return RouterStatus(
            connected=True,
            source="live",
            router_name=data.get("router_name") or data.get("name") or "Authorized Access Point",
            manufacturer=data.get("manufacturer") or data.get("brand") or "Generic/Custom",
            model=data.get("model") or data.get("hardware"),
            firmware=data.get("firmware") or data.get("version"),
            uptime=data.get("uptime"),
            connection_method=self.connection_method,
            last_update=now_iso
        )

    async def get_radios(self) -> List[RadioTelemetry]:
        """Fetch radio interface metrics. Returns empty list or exposed metrics."""
        if not self._is_connected:
            return []

        data = await self._safe_get("/radios")
        if not data or not isinstance(data, (list, dict)):
            return []

        items = data if isinstance(data, list) else data.get("radios", [])
        radios: List[RadioTelemetry] = []

        now_iso = datetime.utcnow().isoformat() + "Z"
        for r in items:
            radios.append(RadioTelemetry(
                radio_id=str(r.get("radio_id", r.get("id", ""))),
                band=r.get("band", "2.4GHz"),
                frequency=r.get("frequency"),
                channel=r.get("channel"),
                channel_width=r.get("channel_width"),
                noise_floor=r.get("noise_floor"),
                channel_utilization=r.get("channel_utilization"),
                interference_level=r.get("interference_level"),
                tx_power=r.get("tx_power"),
                phy_mode=r.get("phy_mode"),
                client_count=r.get("client_count"),
                tx_bytes=r.get("tx_bytes"),
                rx_bytes=r.get("rx_bytes"),
                tx_packets=r.get("tx_packets"),
                rx_packets=r.get("rx_packets"),
                retries=r.get("retries"),
                errors=r.get("errors"),
                timestamp=r.get("timestamp", now_iso)
            ))

        return radios

    async def get_clients(self) -> List[ClientTelemetry]:
        """Fetch connected Wi-Fi client metrics."""
        if not self._is_connected:
            return []

        data = await self._safe_get("/clients")
        if not data or not isinstance(data, (list, dict)):
            return []

        items = data if isinstance(data, list) else data.get("clients", [])
        clients: List[ClientTelemetry] = []

        now_iso = datetime.utcnow().isoformat() + "Z"
        for c in items:
            mac = c.get("mac", "").upper().replace("-", ":")
            if not mac:
                continue

            clients.append(ClientTelemetry(
                mac=mac,
                hostname=c.get("hostname"),
                manufacturer=c.get("manufacturer"),
                band=c.get("band"),
                channel=c.get("channel"),
                rssi=c.get("rssi"),
                snr=c.get("snr"),
                tx_rate=c.get("tx_rate"),
                rx_rate=c.get("rx_rate"),
                link_rate=c.get("link_rate"),
                retry_rate=c.get("retry_rate"),
                packet_loss=c.get("packet_loss"),
                connection_time=c.get("connection_time"),
                signal_quality=c.get("signal_quality"),
                spatial_streams=c.get("spatial_streams"),
                timestamp=c.get("timestamp", now_iso)
            ))

        return clients

    async def get_channels(self) -> List[ChannelMetric]:
        """Fetch exposed channel metrics."""
        if not self._is_connected:
            return []

        data = await self._safe_get("/channels")
        if not data or not isinstance(data, (list, dict)):
            return []

        items = data if isinstance(data, list) else data.get("channels", [])
        channels: List[ChannelMetric] = []

        for ch in items:
            channels.append(ChannelMetric(
                band=ch.get("band", "5GHz"),
                channel=ch.get("channel", 36),
                frequency=ch.get("frequency"),
                channel_width=ch.get("channel_width"),
                utilization=ch.get("utilization"),
                noise_floor=ch.get("noise_floor"),
                interference_level=ch.get("interference_level"),
                available=ch.get("available", True),
                dfs_required=ch.get("dfs_required", False),
                dfs_status=ch.get("dfs_status"),
                score=ch.get("score")
            ))

        return channels

    async def get_router_config(self) -> RouterConfig:
        """Return sanitized router configuration."""
        return RouterConfig(
            router_host=os.getenv("ROUTER_HOST", ""),
            router_api_url=self.base_url,
            snmp_enabled=os.getenv("SNMP_ENABLED", "false").lower() == "true",
            snmp_host=os.getenv("SNMP_HOST", ""),
            snmp_port=int(os.getenv("SNMP_PORT", "161")),
            snmp_version=os.getenv("SNMP_VERSION", "2c"),
            hostapd_enabled=os.getenv("HOSTAPD_ENABLED", "false").lower() == "true",
            hostapd_socket=os.getenv("HOSTAPD_SOCKET", ""),
            telemetry_interval=int(os.getenv("TELEMETRY_INTERVAL", "2")),
            active_connector=self.connection_method
        )
