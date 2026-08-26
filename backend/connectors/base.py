from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional
from models.router import RouterStatus, RouterConfig
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.channel import ChannelMetric
from models.telemetry import MetricValue


class MetricUnavailableError(Exception):
    """Raised when a specific metric is not exposed by the configured router."""
    pass


class RouterConnector(ABC):
    """
    Abstract base class for router/access point telemetry connectors.
    All router adapters (REST API, SNMP, hostapd, vendor-specific) must derive from this class
    and normalize their vendor data into Pydantic models.
    """

    def __init__(self, connection_method: str = "base"):
        self.connection_method = connection_method
        self._is_connected: bool = False

    @abstractmethod
    async def connect(self) -> bool:
        """Establish connection to the authorized router/AP interface."""
        pass

    @abstractmethod
    async def disconnect(self) -> None:
        """Gracefully disconnect from the router/AP interface."""
        pass

    def is_connected(self) -> bool:
        """Return current connection status."""
        return self._is_connected

    @abstractmethod
    async def get_status(self) -> RouterStatus:
        """Fetch router status, system metrics, and firmware metadata."""
        pass

    @abstractmethod
    async def get_radios(self) -> List[RadioTelemetry]:
        """Fetch all exposed radio interface metrics."""
        pass

    @abstractmethod
    async def get_clients(self) -> List[ClientTelemetry]:
        """Fetch connected Wi-Fi client telemetry."""
        pass

    @abstractmethod
    async def get_channels(self) -> List[ChannelMetric]:
        """Fetch exposed channel metrics and interference info."""
        pass

    @abstractmethod
    async def get_router_config(self) -> RouterConfig:
        """Fetch sanitized router configuration (excluding credentials)."""
        pass

    @staticmethod
    def build_unavailable_metric(reason: str = "Metric is not exposed by the configured router interface.") -> Dict[str, Any]:
        """Utility method to construct standardized metric unavailable responses."""
        return MetricValue(
            available=False,
            value=None,
            reason=reason
        ).model_dump()
