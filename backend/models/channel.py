from typing import List, Optional
from pydantic import BaseModel, Field


class ChannelMetric(BaseModel):
    band: str = Field(..., description="Wi-Fi band (2.4GHz, 5GHz, 6GHz)")
    channel: int = Field(..., description="Channel number")
    frequency: Optional[float] = Field(default=None, description="Center frequency in MHz")
    channel_width: Optional[str] = Field(default=None, description="Channel width e.g. 20MHz, 40MHz, 80MHz")
    utilization: Optional[float] = Field(default=None, description="Channel utilization percentage 0-100%")
    noise_floor: Optional[float] = Field(default=None, description="Noise floor in dBm")
    interference_level: Optional[float] = Field(default=None, description="Interference percentage")
    available: bool = Field(default=True, description="Whether channel is available for operation")
    dfs_required: bool = Field(default=False, description="DFS operation required")
    dfs_status: Optional[str] = Field(default=None, description="DFS status: cleared, radar_detected, unavailable")
    score: Optional[float] = Field(default=None, description="Calculated channel quality score 0-100")


class ChannelAnalysis(BaseModel):
    source: str = Field(default="live", description="Data source indicator ('live')")
    band: str = Field(..., description="Target band")
    current_channel: Optional[int] = Field(default=None, description="Currently active primary channel")
    channels: List[ChannelMetric] = Field(default_factory=list, description="Exposed channel list")
    recommended_channel: Optional[int] = Field(default=None, description="Recommended optimal channel")
    score: Optional[float] = Field(default=None, description="Current channel score")
    confidence: Optional[float] = Field(default=None, description="Recommendation confidence score 0.0-1.0")
    reasoning: Optional[str] = Field(default=None, description="Channel analysis reasoning")


class ChannelRecommendation(BaseModel):
    recommendation_available: bool = Field(..., description="Whether recommendation could be generated from live data")
    current_channel: Optional[int] = Field(default=None)
    recommended_channel: Optional[int] = Field(default=None)
    score: Optional[float] = Field(default=None)
    confidence: Optional[float] = Field(default=None)
    reasoning: Optional[str] = Field(default=None)
    reason: Optional[str] = Field(default=None, description="Reason if recommendation is unavailable")
