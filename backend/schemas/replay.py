from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class DataProvenance(BaseModel):
    """Metadata detailing data origin, separating authentic historical records from synthetic simulation."""
    source_type: str = Field(..., description="e.g. reconstructed_historical_simulation")
    source_name: str = Field(..., description="Agency or organization archival source")
    authentic_base: bool = Field(..., description="True if regional baseline meteorological data is authentic")
    synthetic_telemetry: bool = Field(..., description="True if in-situ sensor data is counterfactual reconstruction")
    simulation: bool = Field(True, description="Always True for replay simulations")
    citation: str = Field(..., description="Public citations or meteorological archive reference")
    notes: str = Field(..., description="Explicit distinction between observed vs reconstructed parameters")


class AuthenticContext(BaseModel):
    """Verified historical and meteorological ground truth facts from authoritative agencies."""
    historical_event_date: str
    reporting_agency: str
    recorded_rainfall_mm_24h: Optional[float] = None
    recorded_cumulative_rain_mm: Optional[float] = None
    official_damage_summary: str
    verified_timeline_anchor: str


class ReconstructedTelemetry(BaseModel):
    """Counterfactual high-frequency environmental and geotechnical signals."""
    rainfall_1h_mm: float = Field(..., ge=0.0)
    rainfall_accum_48h_mm: float = Field(..., ge=0.0)
    soil_moisture_pct: float = Field(..., ge=0.0, le=100.0)
    pore_pressure_kpa: float = Field(..., ge=0.0)
    ground_movement_mm: float = Field(..., ge=0.0)
    tilt_deg: float = Field(..., ge=0.0)
    vibration_g: float = Field(..., ge=0.0)
    insar_velocity_mm_yr: float = Field(..., ge=0.0)
    slope_angle_deg: float = Field(..., ge=0.0, le=90.0)


class ContributingFactor(BaseModel):
    """Breakdown of individual environmental contributors to the overall risk score."""
    factor_name: str
    score_contribution: float
    weight_pct: float
    severity: str  # "LOW", "MODERATE", "HIGH", "CRITICAL"
    description: str


class RiskAssessment(BaseModel):
    """Deterministic, explainable risk score (0-100) and qualitative threat level."""
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: str  # "LOW", "MODERATE", "HIGH", "CRITICAL"
    trend: str       # "STABLE", "SLOW_INCREASE", "RAPID_INCREASE", "CRITICAL_SPIKE"
    contributing_factors: List[ContributingFactor]
    confidence_pct: Optional[int] = Field(
        None,
        description="Deprecated: no confidence percentage is emitted without a validated calibration method.",
    )
    summary: str


class TriggeredAlert(BaseModel):
    """Alert broadcast package dispatched when risk reaches HIGH or CRITICAL."""
    alert_id: str
    severity: str
    risk_score: int
    message: str
    timestamp: str
    affected_infrastructure: List[str]
    recommended_response: str
    mqtt_topic: str


class ReplayStep(BaseModel):
    """Single chronological slice in the historical replay timeline."""
    step_index: int
    time_offset: str  # e.g., "T-48h", "T-24h", "T-0"
    relative_hours: float
    label: str
    authentic_context: AuthenticContext
    reconstructed_telemetry: ReconstructedTelemetry
    risk_assessment: RiskAssessment
    triggered_alert: Optional[TriggeredAlert] = None


class HistoricalScenario(BaseModel):
    """Complete definition of a historical replay disaster event."""
    id: str
    name: str
    region: str
    coordinates: Dict[str, float]
    date_range: str
    event_type: str
    description: str
    provenance: DataProvenance
    steps: List[ReplayStep]
    total_steps: int


class ScenarioSummary(BaseModel):
    """Brief metadata summary for scenario selection dropdowns."""
    id: str
    name: str
    region: str
    date_range: str
    event_type: str
    provenance: DataProvenance
    total_steps: int
