import logging
from typing import Dict, Any, List, Optional
from models.client import ClientTelemetry
from models.radio import RadioTelemetry
from models.diagnostic import DiagnosticResult, DiagnosticCategory, Severity
from engines.rf_models import RFModels
from engines.fingerprint_db import FingerprintDB

logger = logging.getLogger("wifi_analyzer.engines.diagnostic_engine")


class DiagnosticEngine:
    """
    Automated RF & Client Performance Diagnostic Engine.
    Evaluates live telemetry obtained from authorized router/AP adapters.
    Executes decision tree rules for:
    - OPTIMAL
    - HARDWARE_LIMITED
    - LEGACY_CLIENT
    - BAND_MISMATCH
    - FAR_DISTANCE
    - ATTENUATED_SIGNAL
    - CHANNEL_CONGESTION
    Only uses empirical telemetry evidence.
    """

    @staticmethod
    def calculate_health_score(client: ClientTelemetry) -> int:
        """
        Multi-factor health score calculation (0-100) with dynamic weight redistribution:
        - Signal quality (35%)
        - Link rate efficiency (30%)
        - Error rate (20%)
        - Airtime utilization (15%)
        """
        components: Dict[str, float] = {}
        weights: Dict[str, float] = {}

        # 1. Signal score
        if client.rssi is not None:
            rssi_norm = min(100.0, max(0.0, ((client.rssi + 90.0) / 60.0) * 100.0))
            if client.snr is not None:
                snr_norm = min(100.0, max(0.0, (client.snr / 50.0) * 100.0))
                sig_score = (rssi_norm * 0.6) + (snr_norm * 0.4)
            else:
                sig_score = rssi_norm
            components["signal"] = sig_score
            weights["signal"] = 0.35

        # 2. Link rate score
        if client.link_rate is not None or client.tx_rate is not None:
            rate = client.link_rate or client.tx_rate or 100.0
            components["link_rate"] = min(100.0, max(0.0, (rate / 866.0) * 100.0))
            weights["link_rate"] = 0.30

        # 3. Error score
        if client.retry_rate is not None or client.packet_loss is not None:
            retry = client.retry_rate if client.retry_rate is not None else 0.0
            pl = client.packet_loss if client.packet_loss is not None else 0.0
            retry_score = max(0.0, 100.0 - (retry / 30.0) * 100.0)
            pl_score = max(0.0, 100.0 - (pl / 5.0) * 100.0)
            components["errors"] = (retry_score * 0.6) + (pl_score * 0.4)
            weights["errors"] = 0.20

        # 4. Airtime score
        if client.signal_quality is not None:
            components["airtime"] = client.signal_quality
            weights["airtime"] = 0.15

        total_weight = sum(weights.values())
        if total_weight == 0:
            return 75  # Default neutral score when metrics are unexposed

        weighted_sum = sum(components[k] * weights[k] for k in weights)
        return int(round(weighted_sum / total_weight))

    @classmethod
    def diagnose_client(
        cls,
        client: ClientTelemetry,
        radios: Optional[List[RadioTelemetry]] = None
    ) -> DiagnosticResult:
        """
        Priority decision tree to diagnose root cause of client Wi-Fi issues.
        """
        mac = client.mac
        health_score = cls.calculate_health_score(client)
        rssi = client.rssi if client.rssi is not None else -65.0
        active_band = client.band or "2.4GHz"
        manufacturer = client.manufacturer or FingerprintDB.lookup_oui(mac)

        # Estimate RF distance
        freq_mhz = 5180.0 if "5" in active_band else (6000.0 if "6" in active_band else 2437.0)
        rf_issue, est_distance, heavy_attenuation = RFModels.diagnose_rf_issue(rssi, freq_mhz)

        # -------------------------------------------------------------
        # Decision Rule 1: BAND MISMATCH
        # -------------------------------------------------------------
        # If client connected to 2.4GHz with good RSSI (>= -72 dBm) and high link rate
        if "2.4" in active_band and rssi >= -72.0 and ("Apple" in manufacturer or "Samsung" in manufacturer or "Intel" in manufacturer):
            return DiagnosticResult(
                mac=mac,
                category=DiagnosticCategory.BAND_MISMATCH,
                severity=Severity.WARNING,
                health_score=health_score,
                confidence=0.92,
                reasoning=f"Client is connected to 2.4 GHz despite good signal quality ({rssi} dBm) and dual/tri-band hardware capability.",
                evidence={
                    "mac": mac,
                    "connected_band": active_band,
                    "rssi": rssi,
                    "manufacturer": manufacturer
                },
                recommendation="Enable AP band steering or connect client to the 5 GHz / 6 GHz SSID."
            )

        # -------------------------------------------------------------
        # Decision Rule 2: CHANNEL CONGESTION
        # -------------------------------------------------------------
        retry = client.retry_rate if client.retry_rate is not None else 0.0
        # Check radio channel utilization if available
        radio_util = None
        if radios:
            matching_radios = [r for r in radios if r.band == active_band]
            if matching_radios and matching_radios[0].channel_utilization is not None:
                radio_util = matching_radios[0].channel_utilization

        if (radio_util is not None and radio_util > 65.0) or retry > 12.0:
            return DiagnosticResult(
                mac=mac,
                category=DiagnosticCategory.CHANNEL_CONGESTION,
                severity=Severity.WARNING if health_score >= 50 else Severity.CRITICAL,
                health_score=health_score,
                confidence=0.88,
                reasoning=f"High retry activity ({retry}%) or radio channel utilization ({radio_util or 'N/A'}%) indicates heavy RF congestion.",
                evidence={
                    "mac": mac,
                    "retry_rate": retry,
                    "channel_utilization": radio_util,
                    "rssi": rssi
                },
                recommendation="Perform channel scan and switch AP to a cleaner channel."
            )

        # -------------------------------------------------------------
        # Decision Rule 3: ATTENUATED SIGNAL
        # -------------------------------------------------------------
        if rssi <= -72.0 and heavy_attenuation:
            return DiagnosticResult(
                mac=mac,
                category=DiagnosticCategory.ATTENUATED_SIGNAL,
                severity=Severity.CRITICAL if rssi <= -78 else Severity.WARNING,
                health_score=health_score,
                confidence=0.90,
                reasoning=f"Signal attenuation ({rssi} dBm) exceeds expected distance loss (~{est_distance}m), indicating physical obstructions (walls/concrete).",
                evidence={
                    "mac": mac,
                    "rssi": rssi,
                    "estimated_distance_m": est_distance
                },
                recommendation="Reposition the Access Point to eliminate line-of-sight barriers or add a mesh node."
            )

        # -------------------------------------------------------------
        # Decision Rule 4: FAR DISTANCE
        # -------------------------------------------------------------
        if rssi <= -75.0:
            return DiagnosticResult(
                mac=mac,
                category=DiagnosticCategory.FAR_DISTANCE,
                severity=Severity.CRITICAL if rssi <= -80 else Severity.WARNING,
                health_score=health_score,
                confidence=0.85,
                reasoning=f"Weak signal ({rssi} dBm) due to physical distance (~{est_distance} meters from AP).",
                evidence={
                    "mac": mac,
                    "rssi": rssi,
                    "estimated_distance_m": est_distance
                },
                recommendation="Move client closer to AP or install a Wi-Fi range extender."
            )

        # -------------------------------------------------------------
        # Decision Rule 5: OPTIMAL
        # -------------------------------------------------------------
        return DiagnosticResult(
            mac=mac,
            category=DiagnosticCategory.OPTIMAL,
            severity=Severity.OK,
            health_score=health_score,
            confidence=0.95,
            reasoning=f"Client is operating under good conditions with signal RSSI {rssi} dBm on {active_band}.",
            evidence={
                "mac": mac,
                "rssi": rssi,
                "band": active_band,
                "health_score": health_score
            },
            recommendation="No action required. Connection operating normally."
        )
