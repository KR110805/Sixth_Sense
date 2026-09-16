"""
SIH26001 - Phase 4.2 Risk Intelligence Foundation: Data Types
Internal and external representations for fused environmental, geotechnical, and risk features.
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


class TerrainMetrics(BaseModel):
    slope_deg: float
    elevation_m: float
    curvature: float
    aspect_deg: Optional[float] = None
    susceptibility_score: float = Field(..., ge=0.0, le=1.0)
    provenance: str = "RECONSTRUCTED"


class RainfallMetrics(BaseModel):
    rainfall_1h_mm: Optional[float] = None
    rainfall_3h_mm: Optional[float] = None
    rainfall_24h_mm: Optional[float] = None
    rainfall_72h_mm: Optional[float] = None
    anomaly_score: Optional[float] = Field(None, ge=0.0, le=1.0)
    intensity_trend: str = "STEADY"
    missing_data_indicator: bool = False
    provenance: str = "UNAVAILABLE"


class SoilMetrics(BaseModel):
    soil_wetness_index: Optional[float] = None
    soil_status: str = "UNAVAILABLE"
    reason: Optional[str] = None
    provenance: str = "UNAVAILABLE"


class GroundMetrics(BaseModel):
    movement_mm: Optional[float] = None
    vibration_g: Optional[float] = None
    tilt_deg: Optional[float] = None
    pore_pressure_kpa: Optional[float] = None
    anomaly_score: Optional[float] = Field(None, ge=0.0, le=1.0)
    status: str = "UNAVAILABLE"
    reason: Optional[str] = None
    provenance: str = "UNAVAILABLE"


class SatelliteMetrics(BaseModel):
    change_score: Optional[float] = None
    status: str = "UNAVAILABLE"
    reason: Optional[str] = "No fresh optical/SAR difference map available"
    provenance: str = "UNAVAILABLE"


class DataQualityAssessment(BaseModel):
    completeness_pct: float = Field(..., ge=0.0, le=100.0)
    missing_features: List[str]
    overall_status: str  # HIGH, MEDIUM, LOW, INSUFFICIENT_DATA
    confidence_notes: str


class FusedFeatures(BaseModel):
    location: str
    timestamp: datetime
    terrain: TerrainMetrics
    rainfall: RainfallMetrics
    soil: SoilMetrics
    ground: GroundMetrics
    satellite: SatelliteMetrics
    data_quality: DataQualityAssessment


class ContributingFactor(BaseModel):
    name: str
    score_contribution: float
    weight_pct: float
    severity: str  # LOW, MODERATE, HIGH, CRITICAL
    description: str


class AnomalyResult(BaseModel):
    anomaly_score: float = Field(..., ge=0.0, le=1.0)
    is_anomaly: bool
    features_used: List[str]
    data_quality: str
    provenance: str
    method: str


class RiskAssessmentOutput(BaseModel):
    location: str
    timestamp: datetime
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: str  # LOW, MODERATE, HIGH, CRITICAL
    trend: str  # STABLE, SLOW_INCREASE, RAPID_INCREASE, CRITICAL_SPIKE
    top_contributing_factors: List[ContributingFactor]
    data_quality: DataQualityAssessment
    provenance: Dict[str, Any]
    model_version: str = "4.2.0-prototype"
    explanation: str
    fused_features: Optional[Dict[str, Any]] = None


class WhatIfScenarioInput(BaseModel):
    location: str
    rainfall_multiplier: float = Field(1.0, ge=0.0, le=10.0, description="Multiplier on current 24h/1h rainfall")
    ground_movement_multiplier: float = Field(1.0, ge=0.0, le=10.0, description="Multiplier on ground displacement")
    slope_delta_deg: float = Field(0.0, ge=-20.0, le=20.0, description="Synthetic slope alteration in degrees")


class WhatIfScenarioOutput(BaseModel):
    location: str
    baseline_score: int
    baseline_level: str
    scenario_score: int
    scenario_level: str
    delta_score: int
    changed_factors: List[str]
    is_scenario: bool = True
    label: str = "COUNTERFACTUAL / SCENARIO"
    scenario_explanation: str
