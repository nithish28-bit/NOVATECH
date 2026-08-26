from typing import List, Optional
from fastapi import APIRouter, Query
from models.channel import ChannelAnalysis, ChannelMetric, ChannelRecommendation
from services.channel_service import ChannelService
from routes.router import router_service

router = APIRouter(prefix="/api/channels", tags=["Channels"])

channel_service = ChannelService(router_service)


@router.get("/live", response_model=ChannelAnalysis, summary="Get live channels exposed by router")
async def get_live_channels(
    band: Optional[str] = Query("5GHz", description="Wi-Fi band to inspect (2.4GHz, 5GHz, 6GHz)")
):
    """Return live channels exposed by authorized router with utilization and noise floor metrics."""
    return await channel_service.get_live_channels(target_band=band or "5GHz")


@router.get("/analyze", response_model=ChannelAnalysis, summary="Perform channel analysis")
async def analyze_channels(
    band: Optional[str] = Query("5GHz", description="Wi-Fi band to analyze")
):
    """Analyze actual live channel data and return scored channel report."""
    return await channel_service.get_live_channels(target_band=band or "5GHz")


@router.get("/recommendations", response_model=ChannelRecommendation, summary="Get channel switch recommendations")
async def get_channel_recommendations(
    band: Optional[str] = Query("5GHz", description="Wi-Fi band")
):
    """
    Calculate channel switch recommendation based on available live metrics.
    If insufficient live information exists, returns recommendation_available=False.
    """
    analysis = await channel_service.get_live_channels(target_band=band or "5GHz")
    return ChannelRecommendation(
        recommendation_available=analysis.recommended_channel is not None,
        current_channel=analysis.current_channel,
        recommended_channel=analysis.recommended_channel,
        score=analysis.score,
        confidence=analysis.confidence,
        reasoning=analysis.reasoning,
        reason=None if analysis.recommended_channel else "Insufficient live channel measurements exposed by router."
    )
