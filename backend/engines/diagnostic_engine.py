from typing import Tuple, Dict, Any, List
from models.device import Device, WifiStandard, Band
from models.telemetry import TelemetrySnapshot
from models.diagnostic import DiagnosticResult, DiagnosticCategory, Severity
from engines.rf_models import RFModels

class DiagnosticEngine:
    @staticmethod
    def calculate_health_score(device: Device, telemetry: TelemetrySnapshot) -> int:
        """
        Multi-factor health score calculation (0-100):
        - Signal quality: 35%
        - Link rate efficiency: 30%
        - Error rate: 20%
        - Airtime utilization: 15%
        """
        # 1. Signal score (35%)
        # RSSI normalized (-30 dBm -> 100, -90 dBm -> 0)
        rssi_norm = min(100.0, max(0.0, ((telemetry.rssi + 90.0) / 60.0) * 100.0))
        # SNR normalized (50 dB -> 100, 0 dB -> 0)
        snr_norm = min(100.0, max(0.0, (telemetry.snr / 50.0) * 100.0))
        signal_score = (rssi_norm * 0.6) + (snr_norm * 0.4)

        # 2. Link rate efficiency (30%)
        theoretical_phy = max(1.0, device.capabilities.theoretical_phy_rate)
        efficiency_ratio = min(1.0, max(0.0, telemetry.link_rate / theoretical_phy))
        link_score = efficiency_ratio * 100.0

        # 3. Error score (20%)
        retry_norm = max(0.0, 100.0 - (telemetry.retry_rate / 30.0) * 100.0)
        pl_norm = max(0.0, 100.0 - (telemetry.packet_loss / 5.0) * 100.0)
        error_score = (retry_norm * 0.6) + (pl_norm * 0.4)

        # 4. Airtime score (15%)
        airtime_score = max(0.0, 100.0 - (telemetry.airtime_utilization / 80.0) * 100.0)

        # Weighted final score
        weighted_score = (
            (signal_score * 0.35) +
            (link_score * 0.30) +
            (error_score * 0.20) +
            (airtime_score * 0.15)
        )

        return int(round(min(100.0, max(0.0, weighted_score))))

    @classmethod
    def diagnose_device(cls, device: Device, telemetry: TelemetrySnapshot) -> DiagnosticResult:
        """
        Priority-based decision tree to diagnose root cause of Wi-Fi performance issues.
        Evaluation order:
        1. BAND MISMATCH
        2. CHANNEL CONGESTION
        3. ATTENUATED SIGNAL
        4. FAR DISTANCE / PLACEMENT ISSUE
        5. HARDWARE LIMITED
        6. LEGACY CLIENT
        7. OPTIMAL
        """
        health_score = cls.calculate_health_score(device, telemetry)
        freq_mhz = device.current_connection.frequency_mhz
        active_band_str = str(device.current_connection.active_band.value if hasattr(device.current_connection.active_band, 'value') else device.current_connection.active_band)
        
        supported_bands_str = [str(b.value if hasattr(b, 'value') else b) for b in device.capabilities.supported_bands]
        wifi_std_str = str(device.capabilities.wifi_standard.value if hasattr(device.capabilities.wifi_standard, 'value') else device.capabilities.wifi_standard)

        # RF analysis
        rf_issue_type, est_distance, has_heavy_attenuation = RFModels.diagnose_rf_issue(
            telemetry.rssi, freq_mhz
        )

        # -------------------------------------------------------------
        # Decision Rule 1: BAND MISMATCH
        # -------------------------------------------------------------
        supports_better_band = ("5GHz" in supported_bands_str or "6GHz" in supported_bands_str)
        is_on_24ghz = "2.4GHz" in active_band_str
        sufficient_signal = telemetry.rssi >= -72.0

        if supports_better_band and is_on_24ghz and sufficient_signal:
            better_band = "6GHz" if "6GHz" in supported_bands_str else "5GHz"
            return DiagnosticResult(
                mac=device.mac,
                category=DiagnosticCategory.BAND_MISMATCH,
                severity=Severity.WARNING,
                health_score=health_score,
                confidence=0.92,
                reasoning=f"Device supports {better_band} but is currently connected to 2.4 GHz despite having sufficient signal quality ({telemetry.rssi} dBm).",
                evidence={
                    "active_band": active_band_str,
                    "supported_bands": supported_bands_str,
                    "rssi": telemetry.rssi,
                    "current_link_rate": telemetry.link_rate,
                    "theoretical_max_phy": device.capabilities.theoretical_phy_rate
                },
                recommendation=f"Enable band steering on the Access Point or manually connect the device to the {better_band} network."
            )

        # -------------------------------------------------------------
        # Decision Rule 2: CHANNEL CONGESTION
        # -------------------------------------------------------------
        high_airtime = telemetry.airtime_utilization > 65.0
        high_retry = telemetry.retry_rate > 7.0

        if high_airtime and high_retry:
            return DiagnosticResult(
                mac=device.mac,
                category=DiagnosticCategory.CHANNEL_CONGESTION,
                severity=Severity.WARNING if health_score >= 50 else Severity.CRITICAL,
                health_score=health_score,
                confidence=0.88,
                reasoning=f"High channel airtime utilization ({telemetry.airtime_utilization}%) combined with elevated retry rate ({telemetry.retry_rate}%) indicates heavy RF congestion.",
                evidence={
                    "airtime_utilization": telemetry.airtime_utilization,
                    "retry_rate": telemetry.retry_rate,
                    "channel": device.current_connection.channel,
                    "active_band": active_band_str
                },
                recommendation="Change AP channel to a cleaner channel, move traffic to 5 GHz / 6 GHz, or enable auto-channel selection."
            )

        # -------------------------------------------------------------
        # Decision Rule 3: ATTENUATED SIGNAL
        # -------------------------------------------------------------
        if telemetry.rssi <= -72.0 and has_heavy_attenuation:
            return DiagnosticResult(
                mac=device.mac,
                category=DiagnosticCategory.ATTENUATED_SIGNAL,
                severity=Severity.CRITICAL if telemetry.rssi <= -78 else Severity.WARNING,
                health_score=health_score,
                confidence=0.90,
                reasoning=f"Signal loss ({telemetry.rssi} dBm) is significantly higher than expected from distance alone ({est_distance}m), indicating dense physical barriers (walls/concrete).",
                evidence={
                    "rssi": telemetry.rssi,
                    "snr": telemetry.snr,
                    "estimated_distance_m": est_distance,
                    "barrier_impact": "Heavy attenuation detected"
                },
                recommendation="Reposition the Access Point to eliminate obstruction or deploy an additional mesh node/repeater on the affected side."
            )

        # -------------------------------------------------------------
        # Decision Rule 4: FAR DISTANCE / PLACEMENT ISSUE
        # -------------------------------------------------------------
        if telemetry.rssi <= -75.0:
            return DiagnosticResult(
                mac=device.mac,
                category=DiagnosticCategory.FAR_DISTANCE,
                severity=Severity.CRITICAL if telemetry.rssi <= -80 else Severity.WARNING,
                health_score=health_score,
                confidence=0.85,
                reasoning=f"Weak signal ({telemetry.rssi} dBm) and low SNR ({telemetry.snr} dB) due to high physical distance (~{est_distance} meters from Access Point).",
                evidence={
                    "rssi": telemetry.rssi,
                    "snr": telemetry.snr,
                    "estimated_distance_m": est_distance,
                    "packet_loss": telemetry.packet_loss
                },
                recommendation="Move the device closer to the Access Point, relocate the AP to a central position, or add a mesh node."
            )

        # -------------------------------------------------------------
        # Decision Rule 5: HARDWARE LIMITED
        # -------------------------------------------------------------
        if wifi_std_str in ["Wi-Fi 5", "Wi-Fi 6"] and ("6GHz" in supported_bands_str or device.capabilities.theoretical_phy_rate < 1000):
            # Device hardware maxes out below network capability
            if telemetry.link_rate >= device.capabilities.theoretical_phy_rate * 0.8:
                return DiagnosticResult(
                    mac=device.mac,
                    category=DiagnosticCategory.HARDWARE_LIMITED,
                    severity=Severity.INFO,
                    health_score=health_score,
                    confidence=0.85,
                    reasoning=f"Device is performing near its hardware maximum ({telemetry.link_rate} Mbps / {device.capabilities.theoretical_phy_rate} Mbps max PHY rate). Network capability exceeds device hardware capabilities.",
                    evidence={
                        "wifi_standard": wifi_std_str,
                        "mimo": device.capabilities.mimo,
                        "spatial_streams": device.capabilities.spatial_streams,
                        "theoretical_max_phy": device.capabilities.theoretical_phy_rate
                    },
                    recommendation="Upgrade device Wi-Fi hardware or network adapter to Wi-Fi 6E/7 to achieve higher speeds."
                )

        # -------------------------------------------------------------
        # Decision Rule 6: LEGACY CLIENT
        # -------------------------------------------------------------
        if wifi_std_str == "Wi-Fi 4":
            return DiagnosticResult(
                mac=device.mac,
                category=DiagnosticCategory.LEGACY_CLIENT,
                severity=Severity.INFO,
                health_score=health_score,
                confidence=0.95,
                reasoning=f"Device uses legacy {wifi_std_str} (802.11n) standard, capping performance at {device.capabilities.theoretical_phy_rate} Mbps.",
                evidence={
                    "wifi_standard": wifi_std_str,
                    "mimo": device.capabilities.mimo,
                    "theoretical_max_phy": device.capabilities.theoretical_phy_rate
                },
                recommendation="Consider upgrading device or isolating legacy IoT clients to a separate 2.4 GHz SSID to prevent airtime drag."
            )

        # -------------------------------------------------------------
        # Decision Rule 7: OPTIMAL
        # -------------------------------------------------------------
        return DiagnosticResult(
            mac=device.mac,
            category=DiagnosticCategory.OPTIMAL,
            severity=Severity.OK,
            health_score=health_score,
            confidence=0.98,
            reasoning=f"Optimal connection: strong signal ({telemetry.rssi} dBm), good SNR ({telemetry.snr} dB), high link rate ({telemetry.link_rate} Mbps), and low error rates.",
            evidence={
                "rssi": telemetry.rssi,
                "snr": telemetry.snr,
                "link_rate": telemetry.link_rate,
                "retry_rate": telemetry.retry_rate,
                "packet_loss": telemetry.packet_loss,
                "airtime_utilization": telemetry.airtime_utilization
            },
            recommendation="No action required. Device operating at optimal performance."
        )
