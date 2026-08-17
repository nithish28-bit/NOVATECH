from enum import Enum
from typing import Dict, Any, Optional
from pydantic import BaseModel, Field

class DiagnosticCategory(str, Enum):
    OPTIMAL = "OPTIMAL"
    HARDWARE_LIMITED = "HARDWARE_LIMITED"
    LEGACY_CLIENT = "LEGACY_CLIENT"
    BAND_MISMATCH = "BAND_MISMATCH"
    FAR_DISTANCE = "FAR_DISTANCE"
    ATTENUATED_SIGNAL = "ATTENUATED_SIGNAL"
    CHANNEL_CONGESTION = "CHANNEL_CONGESTION"

class Severity(str, Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    INFO = "info"
    OK = "ok"

class DiagnosticResult(BaseModel):
    mac: str = Field(..., description="Device MAC address")
    category: DiagnosticCategory = Field(..., description="Diagnostic category classification")
    severity: Severity = Field(..., description="Issue severity level")
    health_score: int = Field(..., description="Normalized health score 0-100")
    confidence: float = Field(default=0.95, description="Diagnostic confidence score 0.0-1.0")
    reasoning: str = Field(..., description="Detailed explanation of why this classification was made")
    evidence: Dict[str, Any] = Field(default_factory=dict, description="Supporting evidence data")
    recommendation: str = Field(..., description="Actionable resolution steps")

class HealthOverviewSummary(BaseModel):
    average_health_score: float
    total_connected_devices: int
    critical_issues: int
    warnings: int
    healthy_devices: int

class RFCalculationInput(BaseModel):
    distance_meters: float = Field(..., gt=0, description="Distance in meters")
    frequency_mhz: float = Field(..., gt=0, description="Frequency in MHz")
    environment_type: Optional[str] = Field(default="residential", description="Environment type (open_office, residential, commercial, dense_office)")
    tx_power_dbm: Optional[float] = Field(default=20.0, description="Transmitter power in dBm")
    barrier_type: Optional[str] = Field(default="none", description="Barrier type (drywall, brick, concrete, floor_ceiling, metal_door)")
    barrier_count: Optional[int] = Field(default=0, ge=0, description="Number of barriers")

class RFCalculationResult(BaseModel):
    fspl_db: float
    indoor_path_loss_db: float
    barrier_attenuation_db: float
    total_path_loss_db: float
    received_power_estimate_dbm: float
    estimated_distance_meters: float
    is_estimate: bool = True
