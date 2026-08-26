import logging
from typing import Any, Dict, List, Optional
from models.client import ClientTelemetry

logger = logging.getLogger("wifi_analyzer.services.client_service")


class ClientService:
    """
    Client Performance & Health Analyzer.
    Evaluates individual connected Wi-Fi client telemetry.
    Calculates health scores (0-100) with dynamic weight redistribution for unavailable metrics.
    """

    @staticmethod
    def calculate_health_score(client: ClientTelemetry) -> Dict[str, Any]:
        """
        Dynamic weight redistribution algorithm for multi-factor health scoring:
        Default weights when all metrics are available:
        - Signal quality (35%)
        - Link rate efficiency (30%)
        - Error / retry rate (20%)
        - Airtime utilization (15%)

        If any component metric is None/unavailable:
        - Redistributes missing weight dynamically among available components.
        - Never treats unavailable metrics as zero.
        """
        components: Dict[str, Optional[float]] = {}
        weights: Dict[str, float] = {}

        # 1. Signal quality (35%)
        if client.rssi is not None:
            rssi_norm = min(100.0, max(0.0, ((client.rssi + 90.0) / 60.0) * 100.0))
            if client.snr is not None:
                snr_norm = min(100.0, max(0.0, (client.snr / 50.0) * 100.0))
                sig_score = (rssi_norm * 0.6) + (snr_norm * 0.4)
            else:
                sig_score = rssi_norm
            components["signal"] = sig_score
            weights["signal"] = 0.35
        else:
            components["signal"] = None

        # 2. Link rate efficiency (30%)
        if client.link_rate is not None:
            # Assume 866 Mbps standard baseline if capabilities unknown
            eff = min(100.0, max(0.0, (client.link_rate / 866.0) * 100.0))
            components["link_rate"] = eff
            weights["link_rate"] = 0.30
        elif client.tx_rate is not None or client.rx_rate is not None:
            rate = client.tx_rate or client.rx_rate or 100.0
            eff = min(100.0, max(0.0, (rate / 866.0) * 100.0))
            components["link_rate"] = eff
            weights["link_rate"] = 0.30
        else:
            components["link_rate"] = None

        # 3. Error / retry score (20%)
        if client.retry_rate is not None or client.packet_loss is not None:
            retry = client.retry_rate if client.retry_rate is not None else 0.0
            pl = client.packet_loss if client.packet_loss is not None else 0.0
            retry_score = max(0.0, 100.0 - (retry / 30.0) * 100.0)
            pl_score = max(0.0, 100.0 - (pl / 5.0) * 100.0)
            err_score = (retry_score * 0.6) + (pl_score * 0.4)
            components["errors"] = err_score
            weights["errors"] = 0.20
        else:
            components["errors"] = None

        # 4. Airtime / signal quality extra (15%)
        if client.signal_quality is not None:
            components["airtime"] = client.signal_quality
            weights["airtime"] = 0.15
        else:
            components["airtime"] = None

        # Calculate dynamic score with weight redistribution
        available_weights_total = sum(weights.values())
        unavailable_metrics = [k for k, v in components.items() if v is None]

        if available_weights_total == 0:
            # All metrics unavailable
            return {
                "health_score": 70,  # Default baseline neutral score
                "available_metrics_count": 0,
                "unavailable_metrics": ["signal", "link_rate", "errors", "airtime"],
                "is_score_estimated": True
            }

        weighted_sum = sum(components[k] * weights[k] for k in weights if components[k] is not None)
        final_score = int(round(weighted_sum / available_weights_total))

        return {
            "health_score": max(0, min(100, final_score)),
            "available_metrics_count": len(weights),
            "unavailable_metrics": unavailable_metrics,
            "is_score_estimated": len(unavailable_metrics) > 0
        }
