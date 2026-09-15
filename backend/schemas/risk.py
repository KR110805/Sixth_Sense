"""
SIH26001 - Phase 4.2: Pydantic Schemas for Risk Intelligence Endpoints
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


try:
    from services.risk.types import (
        RiskAssessmentOutput,
        ContributingFactor,
        DataQualityAssessment,
    )
except ImportError:
    from ..services.risk.types import (
        RiskAssessmentOutput,
        ContributingFactor,
        DataQualityAssessment,
    )

ContributingFactorOut = ContributingFactor
DataQualityOut = DataQualityAssessment
RiskAssessmentResponse = RiskAssessmentOutput


class LatestRiskSummaryResponse(BaseModel):
    generated_at: datetime
    locations: List[RiskAssessmentResponse]


class RiskExplanationResponse(BaseModel):
    location: str
    timestamp: datetime
    risk_score: int
    risk_level: str
    trend: str
    summary: str
    driver_narratives: List[str]
    missing_data_narrative: str
    operational_recommendation: str
    model_version: str
    disclaimer: str


class WhatIfScenarioRequest(BaseModel):
    location: str = Field(..., description="Pilot site: guwahati, shillong, or tawang")
    rainfall_multiplier: float = Field(1.0, ge=0.0, le=10.0, description="Multiplier on current 24h/1h rainfall")
    ground_movement_multiplier: float = Field(1.0, ge=0.0, le=10.0, description="Multiplier on ground displacement")
    slope_delta_deg: float = Field(0.0, ge=-20.0, le=20.0, description="Synthetic slope alteration in degrees")


class WhatIfScenarioResponse(BaseModel):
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
