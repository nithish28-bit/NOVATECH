import asyncio
import logging
import os
from collections import deque
from datetime import datetime
from typing import Dict, List, Optional, Set
from fastapi import WebSocket

from services.router_service import RouterService
from models.telemetry import LiveTelemetry
from models.radio import RadioTelemetry
from models.client import ClientTelemetry
from models.router import RouterStatus

logger = logging.getLogger("wifi_analyzer.services.telemetry_service")


class TelemetryService:
    """
    Core Telemetry Manager service responsible for:
    - Periodic background router polling.
    - Stale telemetry detection & timestamp tracking.
    - Real-time WebSocket broadcasting to connected frontend clients.
    - In-memory telemetry history buffer (last N minutes).
    """

    def __init__(self, router_service: RouterService):
        self.router_service = router_service
        self.interval = int(os.getenv("TELEMETRY_INTERVAL", "2"))
        self.stale_threshold = float(os.getenv("STALE_THRESHOLD_SECONDS", "10"))
        self.history_minutes = int(os.getenv("HISTORY_MINUTES", "5"))

        # Max history entries based on polling interval (e.g., 5 min @ 2s = 150 items)
        max_history_length = max(30, int((self.history_minutes * 60) / self.interval))
        self._history_buffer: deque = deque(maxlen=max_history_length)

        self._latest_telemetry: Optional[LiveTelemetry] = None
        self._last_successful_update: Optional[datetime] = None
        self._polling_task: Optional[asyncio.Task] = None
        self._websocket_clients: Set[WebSocket] = set()

    async def start_polling(self) -> None:
        """Start background polling task."""
        if self._polling_task and not self._polling_task.done():
            return
        await self.router_service.connect()
        self._polling_task = asyncio.create_task(self._poll_loop())
        logger.info(f"Telemetry polling loop started (interval={self.interval}s, stale_threshold={self.stale_threshold}s).")

    async def stop_polling(self) -> None:
        """Stop background polling task."""
        if self._polling_task:
            self._polling_task.cancel()
            try:
                await self._polling_task
            except asyncio.CancelledError:
                pass
            self._polling_task = None
        await self.router_service.disconnect()
        logger.info("Telemetry polling loop stopped.")

    async def _poll_loop(self) -> None:
        """Continuous background polling task."""
        while True:
            try:
                await self.poll_once()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error during telemetry poll iteration: {e}")

            await asyncio.sleep(self.interval)

    async def poll_once(self) -> LiveTelemetry:
        """Perform a single telemetry collection pass from authorized router."""
        now = datetime.utcnow()
        now_iso = now.isoformat() + "Z"

        router_status: RouterStatus = await self.router_service.get_status()

        if router_status.connected:
            radios: List[RadioTelemetry] = await self.router_service.get_radios()
            clients: List[ClientTelemetry] = await self.router_service.get_clients()
            self._last_successful_update = now
            data_age = 0.0
            status_str = "fresh"
        else:
            # Router unavailable or disconnected
            radios = []
            clients = []
            if self._last_successful_update:
                data_age = (now - self._last_successful_update).total_seconds()
                status_str = "stale" if data_age <= self.stale_threshold * 3 else "offline"
            else:
                data_age = 999.0
                status_str = "offline"

        last_success_iso = (
            self._last_successful_update.isoformat() + "Z"
            if self._last_successful_update
            else None
        )

        telemetry = LiveTelemetry(
            timestamp=now_iso,
            source="live",
            connection_method=router_status.connection_method,
            data_age=round(data_age, 2),
            status=status_str,
            router=router_status,
            radios=radios,
            clients=clients,
            last_successful_update=last_success_iso
        )

        self._latest_telemetry = telemetry

        # Append to history buffer if fresh or stale
        if status_str != "offline":
            self._history_buffer.append(telemetry.model_dump())

        # Broadcast to WebSocket clients
        await self._broadcast_telemetry(telemetry)

        return telemetry

    def get_live_telemetry(self) -> LiveTelemetry:
        """Return current live telemetry snapshot with stale detection."""
        now = datetime.utcnow()
        now_iso = now.isoformat() + "Z"

        if not self._latest_telemetry:
            return LiveTelemetry(
                timestamp=now_iso,
                source="live",
                connection_method=self.router_service._connector.connection_method,
                data_age=999.0,
                status="offline",
                router=RouterStatus(
                    connected=False,
                    source="live",
                    connection_method=self.router_service._connector.connection_method,
                    last_update=now_iso
                ),
                radios=[],
                clients=[],
                last_successful_update=None
            )

        # Re-evaluate stale status dynamically
        if self._last_successful_update:
            age = (now - self._last_successful_update).total_seconds()
            if age > self.stale_threshold:
                self._latest_telemetry.status = "stale"
                self._latest_telemetry.data_age = round(age, 2)

        return self._latest_telemetry

    def get_history(
        self,
        mac: Optional[str] = None,
        band: Optional[str] = None,
        minutes: Optional[int] = None
    ) -> List[Dict]:
        """Fetch timestamped historical telemetry measurements."""
        results = list(self._history_buffer)

        # Filter by duration if requested
        if minutes and minutes > 0:
            now = datetime.utcnow()
            cutoff_seconds = minutes * 60
            filtered = []
            for item in results:
                try:
                    ts = datetime.fromisoformat(item["timestamp"].replace("Z", ""))
                    if (now - ts).total_seconds() <= cutoff_seconds:
                        filtered.append(item)
                except Exception:
                    filtered.append(item)
            results = filtered

        # Filter by client MAC if requested
        if mac:
            clean_mac = mac.upper().replace("-", ":")
            filtered_history = []
            for entry in results:
                entry_clients = entry.get("clients", [])
                matching_clients = [c for c in entry_clients if c.get("mac") == clean_mac]
                if matching_clients:
                    entry_copy = dict(entry)
                    entry_copy["clients"] = matching_clients
                    filtered_history.append(entry_copy)
            results = filtered_history

        # Filter by band if requested
        if band:
            filtered_history = []
            for entry in results:
                entry_radios = [r for r in entry.get("radios", []) if r.get("band") == band]
                if entry_radios:
                    entry_copy = dict(entry)
                    entry_copy["radios"] = entry_radios
                    filtered_history.append(entry_copy)
            results = filtered_history

        return results

    # -------------------------------------------------------------
    # WebSocket Client Management
    # -------------------------------------------------------------
    async def register_websocket(self, websocket: WebSocket) -> None:
        """Register newly connected WebSocket client."""
        await websocket.accept()
        self._websocket_clients.add(websocket)
        logger.info(f"WebSocket client connected. Total active clients: {len(self._websocket_clients)}")

        # Send initial snapshot immediately upon connect
        initial_snap = self.get_live_telemetry()
        await websocket.send_json({
            "type": "telemetry_snapshot",
            **initial_snap.model_dump()
        })

    def unregister_websocket(self, websocket: WebSocket) -> None:
        """Unregister disconnected WebSocket client."""
        if websocket in self._websocket_clients:
            self._websocket_clients.remove(websocket)
            logger.info(f"WebSocket client disconnected. Total active clients: {len(self._websocket_clients)}")

    async def _broadcast_telemetry(self, telemetry: LiveTelemetry) -> None:
        """Broadcast normalized telemetry update to all connected WebSocket clients."""
        if not self._websocket_clients:
            return

        payload = {
            "type": "telemetry_update",
            **telemetry.model_dump()
        }

        disconnected: List[WebSocket] = []
        for ws in self._websocket_clients:
            try:
                await ws.send_json(payload)
            except Exception as e:
                logger.debug(f"Failed sending update to WebSocket client: {e}")
                disconnected.append(ws)

        for ws in disconnected:
            self.unregister_websocket(ws)
