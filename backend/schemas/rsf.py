"""
SIH26001 - Phase 4.3.2: RSF Early-Warning Request & Response Schemas

Governance:
- Dynamic pre-failure early warning based on rate-and-state friction (RSF) physical simulations.
- Provenance strictly tagged as 'RECONSTRUCTED'.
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
    rainfall_mm_hr: Optional[float] = Field(None, description="Instantaneous rainfall rate in mm/h")
    rainfall_acc_1h: Optional[float] = Field(None, description="1-hour cumulative rainfall")
    rainfall_acc_3h: Optional[float] = Field(None, description="3-hour cumulative rainfall")
    rainfall_acc_6h: Optional[float] = Field(None, description="6-hour cumulative rainfall")
    rainfall_acc_24h: Optional[float] = Field(None, description="24-hour cumulative rainfall")
    pore_pressure_kpa: Optional[float] = Field(None, description="Pore water pressure in kPa")
    pore_pressure_diff_1h: Optional[float] = Field(None, description="Pore pressure change over 1 hour")
    pore_pressure_rate_3h: Optional[float] = Field(None, description="Rate of pore pressure increase over 3h")
    eff_normal_stress_kpa: Optional[float] = Field(None, description="Effective normal stress in kPa")
    log_slip_velocity: Optional[float] = Field(None, description="Log10 of shear slip velocity in m/s")
    velocity_diff_30m: Optional[float] = Field(None, description="Velocity difference over 30 minutes")
    velocity_diff_1h: Optional[float] = Field(None, description="Velocity difference over 1 hour")
    cum_slip_mm: Optional[float] = Field(None, description="Cumulative shear slip displacement in mm")
    slip_rate_1h: Optional[float] = Field(None, description="Shear slip displacement rate over 1h")
    slope_angle_deg: Optional[float] = Field(None, description="Slope inclination angle in degrees")
    depth_m: Optional[float] = Field(None, description="Depth of potential sliding surface in meters")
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
    provenance: str = Field("RECONSTRUCTED", description="Provenance guarantee: rate-and-state friction reconstruction")
