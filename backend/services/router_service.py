import asyncio
import logging
import os
from datetime import datetime
from typing import List, Optional

from connectors.base import RouterConnector
from connectors.router_api import GenericRouterAPIConnector
from connectors.snmp import SNMPConnector
from connectors.hostapd import HostapdConnector
from connectors.local_scanner import LocalNetworkScanner
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric

logger = logging.getLogger("wifi_analyzer.services.router_service")


class RouterService:
    """
    Service isolating the API layer from direct router implementation details.
    Manages active connector selection, connection status, caching, and automatic
    reconnection with exponential backoff if the router goes offline.
    Supports auto-fallback to LocalNetworkScanner when router API is unreachable.
    """

    def __init__(self):
        self._connector: RouterConnector = self._select_connector()
        self._cached_status: Optional[RouterStatus] = None
        self._cached_radios: List[RadioTelemetry] = []
        self._cached_clients: List[ClientTelemetry] = []
        self._cached_channels: List[ChannelMetric] = []

        self._reconnect_attempts = 0
        self._max_reconnect_backoff = 60.0  # Seconds max exponential backoff
        self._is_reconnecting = False
        self._using_fallback = False

    def _select_connector(self) -> RouterConnector:
        """Select appropriate connector based on environment variables."""
        snmp_enabled = os.getenv("SNMP_ENABLED", "false").lower() == "true"
        hostapd_enabled = os.getenv("HOSTAPD_ENABLED", "false").lower() == "true"
        active_connector = os.getenv("ACTIVE_CONNECTOR", "router_api").lower()

        if active_connector == "local_scanner":
            logger.info("Initializing LocalNetworkScanner for device discovery.")
            return LocalNetworkScanner()
        elif hostapd_enabled or active_connector == "hostapd":
            logger.info("Initializing HostapdConnector for router telemetry.")
            return HostapdConnector()
        elif snmp_enabled or active_connector == "snmp":
            logger.info("Initializing SNMPConnector for router telemetry.")
            return SNMPConnector()
        else:
            logger.info("Initializing GenericRouterAPIConnector for router telemetry.")
            return GenericRouterAPIConnector()

    async def connect(self) -> bool:
        """
        Connect to configured router interface.
        If the primary connector fails, automatically falls back to LocalNetworkScanner
        so devices on the local network are always discoverable.
        """
        try:
            connected = await self._connector.connect()
            if connected:
                self._reconnect_attempts = 0
                self._using_fallback = False
                logger.info(f"RouterService connected via {self._connector.connection_method}")
                return True
            else:
                logger.warning(f"RouterService failed connection via {self._connector.connection_method}")
        except Exception as e:
            logger.error(f"Router connection error: {e}")

        # Auto-fallback to local scanner if primary connector failed
        if not isinstance(self._connector, LocalNetworkScanner):
            logger.info("Falling back to LocalNetworkScanner for device discovery...")
            fallback = LocalNetworkScanner()
            try:
                fb_connected = await fallback.connect()
                if fb_connected:
                    self._connector = fallback
                    self._using_fallback = True
                    self._reconnect_attempts = 0
                    logger.info("LocalNetworkScanner fallback connected successfully!")
                    return True
            except Exception as e2:
                logger.error(f"LocalNetworkScanner fallback also failed: {e2}")

        return False

    async def disconnect(self) -> None:
        """Disconnect active router connector."""
        await self._connector.disconnect()

    def is_connected(self) -> bool:
        """Check if router is currently connected."""
        return self._connector.is_connected()

    async def handle_connection_failure(self) -> None:
        """
        Automatic reconnection workflow using exponential backoff:
        1. Mark router disconnected.
        2. Stop presenting new data as live.
        3. Attempt reconnection using exponential backoff.
        4. Restore telemetry after successful reconnection.
        """
        if self._is_reconnecting:
            return

        self._is_reconnecting = True
        self._reconnect_attempts += 1
        backoff_seconds = min(self._max_reconnect_backoff, (2 ** min(self._reconnect_attempts, 6)))
        logger.warning(
            f"Router disconnected. Attempting reconnection #{self._reconnect_attempts} in {backoff_seconds}s..."
        )

        await asyncio.sleep(backoff_seconds)
        success = await self.connect()
        if success:
            logger.info("Router successfully reconnected.")
            self._is_reconnecting = False
        else:
            self._is_reconnecting = False
            # Trigger subsequent attempt asynchronously without blocking main loop
            asyncio.create_task(self.handle_connection_failure())

    async def get_status(self) -> RouterStatus:
        """Fetch normalized router status."""
        try:
            status = await self._connector.get_status()
            self._cached_status = status
            return status
        except Exception as e:
            logger.warning(f"Failed fetching status: {e}")
            asyncio.create_task(self.handle_connection_failure())
            now_iso = datetime.utcnow().isoformat() + "Z"
            return RouterStatus(
                connected=False,
                source="live",
                router_name=None,
                manufacturer=None,
                model=None,
                firmware=None,
                uptime=None,
                connection_method=self._connector.connection_method,
                last_update=now_iso
            )

    async def get_radios(self) -> List[RadioTelemetry]:
        """Fetch normalized radio metrics."""
        try:
            radios = await self._connector.get_radios()
            if radios:
                self._cached_radios = radios
            return radios
        except Exception as e:
            logger.warning(f"Failed fetching radios: {e}")
            return self._cached_radios

    async def get_clients(self) -> List[ClientTelemetry]:
        """Fetch normalized client metrics."""
        try:
            clients = await self._connector.get_clients()
            if clients:
                self._cached_clients = clients
            return clients
        except Exception as e:
            logger.warning(f"Failed fetching clients: {e}")
            return self._cached_clients

    async def get_channels(self) -> List[ChannelMetric]:
        """Fetch normalized channel metrics."""
        try:
            channels = await self._connector.get_channels()
            if channels:
                self._cached_channels = channels
            return channels
        except Exception as e:
            logger.warning(f"Failed fetching channels: {e}")
            return self._cached_channels

    async def get_router_config(self) -> RouterConfig:
        """Fetch sanitized router config."""
        return await self._connector.get_router_config()
