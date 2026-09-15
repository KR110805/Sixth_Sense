"""
SIH26001 - Phase 4.3.2: RSF Early-Warning Request & Response Schemas

Governance:
- Dynamic pre-failure early warning based on rate-and-state friction (RSF) physical simulations.
- Provenance strictly tagged as 'RSF_RECONSTRUCTED'.
"""

from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class FactorContribution(BaseModel):
    feature: str = Field(..., description="Name of the physical precursor feature")
    value: float = Field(..., description="Observed value")
    importance: float = Field(..., description="Model feature importance weight")
    description: str = Field(..., description="Human-readable precursor explanation")


class RSFEarlyWarningRequest(BaseModel):
    # Optional physical parameters / instantaneous readings
    rainfall_mm_hr: Optional[float] = Field(0.0, description="Instantaneous rainfall rate in mm/h")
    rainfall_acc_1h: Optional[float] = Field(0.0, description="1-hour cumulative rainfall")
    rainfall_acc_3h: Optional[float] = Field(0.0, description="3-hour cumulative rainfall")
    rainfall_acc_6h: Optional[float] = Field(0.0, description="6-hour cumulative rainfall")
    rainfall_acc_24h: Optional[float] = Field(0.0, description="24-hour cumulative rainfall")
    pore_pressure_kpa: Optional[float] = Field(0.0, description="Pore water pressure in kPa")
    pore_pressure_diff_1h: Optional[float] = Field(0.0, description="Pore pressure change over 1 hour")
    pore_pressure_rate_3h: Optional[float] = Field(0.0, description="Rate of pore pressure increase over 3h")
    eff_normal_stress_kpa: Optional[float] = Field(30.25, description="Effective normal stress in kPa")
    log_slip_velocity: Optional[float] = Field(-8.0, description="Log10 of shear slip velocity in m/s")
    velocity_diff_30m: Optional[float] = Field(0.0, description="Velocity difference over 30 minutes")
    velocity_diff_1h: Optional[float] = Field(0.0, description="Velocity difference over 1 hour")
    cum_slip_mm: Optional[float] = Field(0.0, description="Cumulative shear slip displacement in mm")
    slip_rate_1h: Optional[float] = Field(0.0, description="Shear slip displacement rate over 1h")
    slope_angle_deg: Optional[float] = Field(35.0, description="Slope inclination angle in degrees")
    depth_m: Optional[float] = Field(2.0, description="Depth of potential sliding surface in meters")
    additional_features: Optional[Dict[str, float]] = Field(default_factory=dict, description="Arbitrary extra precomputed RSF features")


class RSFEarlyWarningResponse(BaseModel):
    warning_score: float = Field(..., ge=0.0, le=100.0, description="Landslide pre-failure early-warning score (0-100)")
    risk_level: str = Field(..., description="Operational alert tier: LOW, MODERATE, HIGH, CRITICAL")
    model_probability: float = Field(..., ge=0.0, le=1.0, description="Model probability estimate")
    probability_interpretation: str = Field(..., description="Clarification that this is an uncalibrated empirical model estimate")
    warning_horizon: str = Field(..., description="Warning lookahead horizon (e.g. '3h')")
    top_factors: List[FactorContribution] = Field(default_factory=list, description="Top precursor features influencing the warning")
    data_completeness: float = Field(..., ge=0.0, le=1.0, description="Completeness of submitted observation vector")
    model_version: str = Field(..., description="Model identifier")
    provenance: str = Field("RSF_RECONSTRUCTED", description="Provenance guarantee: rate-and-state friction simulation")
