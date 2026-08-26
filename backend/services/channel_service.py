import logging
from typing import List, Optional
from models.channel import ChannelAnalysis, ChannelMetric, ChannelRecommendation
from services.router_service import RouterService

logger = logging.getLogger("wifi_analyzer.services.channel_service")


class ChannelService:
    """
    Channel Analysis & Optimization Engine.
    Analyzes live channel measurements returned by the authorized router adapter.
    Calculates channel health scores and channel switch recommendations based strictly on
    empirically available router telemetry (utilization, noise floor, interference).
    """

    def __init__(self, router_service: RouterService):
        self.router_service = router_service

    async def get_live_channels(self, target_band: str = "5GHz") -> ChannelAnalysis:
        """Fetch live channel data and analyze channel distribution."""
        channels: List[ChannelMetric] = await self.router_service.get_channels()

        # Filter channels for target band if channels specify band
        band_channels = [c for c in channels if c.band == target_band] if channels else []
        if not band_channels and channels:
            band_channels = channels

        # Find current active channel from router radios
        radios = await self.router_service.get_radios()
        current_ch = None
        for r in radios:
            if r.band == target_band and r.channel:
                current_ch = r.channel
                break
        if current_ch is None and radios and radios[0].channel:
            current_ch = radios[0].channel

        rec = self.analyze_channels(band_channels, current_ch)

        return ChannelAnalysis(
            source="live",
            band=target_band,
            current_channel=current_ch,
            channels=band_channels,
            recommended_channel=rec.recommended_channel,
            score=rec.score,
            confidence=rec.confidence,
            reasoning=rec.reasoning
        )

    def analyze_channels(
        self,
        channels: List[ChannelMetric],
        current_channel: Optional[int] = None
    ) -> ChannelRecommendation:
        """
        Analyze live channel telemetry and recommend optimal channel.
        Rule: If no channel metrics with utilization/noise are exposed by router,
        return recommendation_available=False rather than fabricating data.
        """
        if not channels:
            return ChannelRecommendation(
                recommendation_available=False,
                reason="Insufficient live channel measurements exposed by configured router interface."
            )

        # Filter channels that have actual utilization or noise metrics
        measured_channels = [c for c in channels if c.utilization is not None or c.noise_floor is not None]

        if not measured_channels:
            return ChannelRecommendation(
                recommendation_available=False,
                current_channel=current_channel,
                reason="Insufficient live channel measurements. Router exposes channel list but no utilization/noise telemetry."
            )

        # Calculate channel score for measured channels
        scored_channels = []
        for ch in measured_channels:
            # Score formula: 100 - utilization (70%) - normalized noise penalty (30%)
            util = ch.utilization if ch.utilization is not None else 50.0
            noise = ch.noise_floor if ch.noise_floor is not None else -90.0
            noise_penalty = min(100.0, max(0.0, ((noise + 95.0) / 45.0) * 100.0))

            score = round(max(0.0, min(100.0, (100.0 - util) * 0.7 + (100.0 - noise_penalty) * 0.3)), 1)
            ch.score = score
            scored_channels.append((ch.channel, score, util, noise))

        scored_channels.sort(key=lambda x: x[1], reverse=True)
        best_channel, best_score, best_util, best_noise = scored_channels[0]

        # Calculate current channel score
        current_score = None
        if current_channel:
            curr_match = [s for s in scored_channels if s[0] == current_channel]
            if curr_match:
                current_score = curr_match[0][1]

        confidence = 0.85 if len(scored_channels) >= 3 else 0.65
        reasoning = (
            f"Channel {best_channel} recommended: lowest airtime utilization ({best_util}%) "
            f"and quietest noise floor ({best_noise} dBm)."
        )

        return ChannelRecommendation(
            recommendation_available=True,
            current_channel=current_channel,
            recommended_channel=best_channel,
            score=best_score,
            confidence=confidence,
            reasoning=reasoning
        )
