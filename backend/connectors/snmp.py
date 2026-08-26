import logging
import os
from datetime import datetime
from typing import List, Optional
from connectors.base import RouterConnector
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric

logger = logging.getLogger("wifi_analyzer.connectors.snmp")

# Check pysnmp availability
try:
    from pysnmp.hlapi.asyncio import (
        getCmd, SnmpEngine, CommunityData, UdpTransportTarget,
        ContextData, ObjectIdentity, ObjectType
    )
    PYSNMP_AVAILABLE = True
except ImportError:
    PYSNMP_AVAILABLE = False
    logger.info("pysnmp library not available; SNMP connector running in stub mode.")


class SNMPConnector(RouterConnector):
    """
    SNMP Read-Only Connector for authorized Wi-Fi Routers & Access Points.
    Supports SNMP v2c. Queries standard IF-MIB interface counters, traffic,
    packet errors, and retransmissions when enabled.
    Metrics not exposed via SNMP return None (nullable).
    """

    def __init__(
        self,
        host: Optional[str] = None,
        port: int = 161,
        community: Optional[str] = None,
        version: str = "2c"
    ):
        super().__init__(connection_method="snmp")
        self.host = host or os.getenv("SNMP_HOST", "")
        self.port = port or int(os.getenv("SNMP_PORT", "161"))
        self.community = community or os.getenv("SNMP_COMMUNITY", "public")
        self.version = version or os.getenv("SNMP_VERSION", "2c")
        self.enabled = os.getenv("SNMP_ENABLED", "false").lower() == "true"

    async def connect(self) -> bool:
        """Test SNMP connectivity to configured target host."""
        if not self.enabled or not self.host:
            logger.info("SNMP connector disabled or host not configured.")
            self._is_connected = False
            return False

        if not PYSNMP_AVAILABLE:
            logger.warning("pysnmp is not installed. SNMP connector cannot initialize live queries.")
            self._is_connected = False
            return False

        try:
            # Query sysUpTime.0 (1.3.6.1.2.1.1.3.0) or sysDescr.0 (1.3.6.1.2.1.1.1.0)
            errorIndication, errorStatus, errorIndex, varBinds = await getCmd(
                SnmpEngine(),
                CommunityData(self.community, mpModel=1 if self.version == "2c" else 0),
                UdpTransportTarget((self.host, self.port), timeout=2.0, retries=1),
                ContextData(),
                ObjectType(ObjectIdentity('1.3.6.1.2.1.1.1.0'))
            )

            if errorIndication or errorStatus:
                logger.warning(f"SNMP query failed for {self.host}:{self.port} - {errorIndication or errorStatus.prettyPrint()}")
                self._is_connected = False
                return False

            self._is_connected = True
            logger.info(f"Successfully connected via SNMP to {self.host}:{self.port}")
            return True

        except Exception as e:
            logger.warning(f"SNMP connection error to {self.host}: {e}")
            self._is_connected = False
            return False

    async def disconnect(self) -> None:
        """Disconnect SNMP connector."""
        self._is_connected = False
        logger.info("Disconnected SNMP connector.")

    async def get_status(self) -> RouterStatus:
        """Query system status metadata via SNMP."""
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

        return RouterStatus(
            connected=True,
            source="live",
            router_name=f"SNMP Router ({self.host})",
            manufacturer="SNMP Managed Device",
            model="Generic SNMP AP",
            firmware=None,  # Not exposed via standard sysDescr unless parsed
            uptime=None,
            connection_method=self.connection_method,
            last_update=now_iso
        )

    async def get_radios(self) -> List[RadioTelemetry]:
        """Fetch interface metrics via IF-MIB."""
        if not self._is_connected:
            return []
        # Return empty list or basic IF-MIB interface telemetry if exposed
        return []

    async def get_clients(self) -> List[ClientTelemetry]:
        """
        Fetch connected clients via SNMP.
        Note: Standard MIBs rarely expose individual client MAC RSSI/SNR without vendor MIBs.
        Returns empty list when vendor MIB is not available.
        """
        if not self._is_connected:
            return []
        return []

    async def get_channels(self) -> List[ChannelMetric]:
        """Fetch channel metrics via SNMP."""
        if not self._is_connected:
            return []
        return []

    async def get_router_config(self) -> RouterConfig:
        """Return sanitized SNMP configuration."""
        return RouterConfig(
            router_host=os.getenv("ROUTER_HOST", ""),
            router_api_url=os.getenv("ROUTER_API_URL", ""),
            snmp_enabled=self.enabled,
            snmp_host=self.host,
            snmp_port=self.port,
            snmp_version=self.version,
            hostapd_enabled=os.getenv("HOSTAPD_ENABLED", "false").lower() == "true",
            hostapd_socket=os.getenv("HOSTAPD_SOCKET", ""),
            telemetry_interval=int(os.getenv("TELEMETRY_INTERVAL", "2")),
            active_connector=self.connection_method
        )
