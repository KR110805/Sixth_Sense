"""
SIH26001 - Phase 4.5: Multi-Source Risk Fusion Schemas

Governance:
- Combines static susceptibility, RSF early-warning, and live environmental signals
  into ONE explainable final risk assessment.
- Missing data reduces evidence quality/completeness, NOT hazard risk score.
- Final score is called 'risk_score', never 'probability'.
- Each source is optional; active weights are normalized over present sources only.
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


# ─── Input Schemas ───────────────────────────────────────────────

class SusceptibilityInput(BaseModel):
    """Static ML susceptibility evidence from POST /api/v1/ml/susceptibility."""
    susceptibility_score: float = Field(
        ..., ge=0.0, le=1.0,
        description="ML-predicted static susceptibility [0, 1]"
    )
    model_version: Optional[str] = Field(None, description="Source model version identifier")


class RSFEarlyWarningInput(BaseModel):
    """Dynamic RSF early-warning evidence from POST /api/v1/ml/rsf-early-warning."""
    warning_score: float = Field(
        ..., ge=0.0, le=100.0,
        description="RSF pre-failure warning score [0, 100]"
    )
    model_probability: float = Field(
        ..., ge=0.0, le=1.0,
        description="RSF model probability estimate [0, 1]"
    )
    risk_level: Optional[str] = Field(None, description="Upstream RSF risk tier")
    provenance: str = Field("RSF_RECONSTRUCTED", description="RSF data provenance tag")


class EnvironmentalInput(BaseModel):
    """Live environmental / sensor evidence."""
    rainfall_1h_mm: Optional[float] = Field(None, ge=0.0, description="1-hour rainfall in mm")
    rainfall_24h_mm: Optional[float] = Field(None, ge=0.0, description="24-hour cumulative rainfall in mm")
    soil_moisture_pct: Optional[float] = Field(None, ge=0.0, le=100.0, description="Soil moisture %")
    pore_pressure_kpa: Optional[float] = Field(None, ge=0.0, description="Pore water pressure in kPa")
    ground_movement_mm: Optional[float] = Field(None, ge=0.0, description="Ground displacement in mm")
    tilt_deg: Optional[float] = Field(None, ge=0.0, description="Tilt angle in degrees")
    vibration_g: Optional[float] = Field(None, ge=0.0, description="Vibration amplitude in g-force")


class FusionInput(BaseModel):
    """
    Top-level request for risk fusion.
    All three sources are optional — fusion works with any subset.
    """
    location: str = Field(..., description="Site identifier (e.g., guwahati, shillong, tawang)")
    timestamp: Optional[datetime] = Field(None, description="Assessment timestamp (defaults to now)")
    susceptibility: Optional[SusceptibilityInput] = Field(
        None, description="Static ML susceptibility evidence (optional)"
    )
    rsf_early_warning: Optional[RSFEarlyWarningInput] = Field(
        None, description="RSF dynamic early-warning evidence (optional)"
    )
    environmental: Optional[EnvironmentalInput] = Field(
        None, description="Live environmental / sensor evidence (optional)"
    )


# ─── Output Schemas ──────────────────────────────────────────────

class EvidenceContribution(BaseModel):
    """One source's contribution to the fused risk score."""
    source: str = Field(..., description="Evidence source name")
    raw_score: float = Field(..., description="Source's own score normalized to [0, 100]")
    weight: float = Field(..., description="Assigned base weight for this source")
    active_weight: float = Field(..., description="Normalized weight among present sources")
    weighted_contribution: float = Field(..., description="active_weight × raw_score contribution to final")
    available: bool = Field(..., description="Whether this source was present")
    provenance: Optional[str] = Field(None, description="Upstream provenance tag if applicable")


class ConflictFlag(BaseModel):
    """Detects contradictions between evidence sources."""
    pair: str = Field(..., description="The two conflicting sources, e.g. 'susceptibility vs rsf'")
    severity: str = Field(..., description="MINOR, MODERATE, or MAJOR")
    description: str = Field(..., description="Human-readable conflict description")


class DataQualityReport(BaseModel):
    """Assessment of input data completeness and quality."""
    sources_present: int = Field(..., ge=0, le=3, description="Number of evidence sources provided (0-3)")
    sources_total: int = Field(3, description="Total possible sources")
    evidence_completeness: float = Field(
        ..., ge=0.0, le=1.0,
        description="Fraction of total evidence available (0=none, 1=all)"
    )
    missing_sources: List[str] = Field(default_factory=list, description="Names of missing sources")
    environmental_fields_present: int = Field(0, description="Number of non-null environmental fields")
    environmental_fields_total: int = Field(7, description="Total environmental fields")
    quality_tier: str = Field(..., description="FULL, DEGRADED, or MINIMAL")


class FusionResponse(BaseModel):
    """
    Fused multi-source risk assessment response.
    The 'risk_score' is NOT a probability — it is a 0–100 composite risk index.
    """
    location: str = Field(..., description="Site identifier")
    timestamp: datetime = Field(..., description="Assessment timestamp")
    risk_score: float = Field(
        ..., ge=0.0, le=100.0,
        description="Fused multi-source risk score [0, 100]. NOT a probability."
    )
    risk_level: str = Field(..., description="Operational alert tier: LOW, MODERATE, HIGH, CRITICAL")
    evidence_contributions: List[EvidenceContribution] = Field(
        ..., description="Breakdown of each source's weighted contribution"
    )
    conflicts: List[ConflictFlag] = Field(
        default_factory=list,
        description="Detected inter-source contradictions"
    )
    data_quality: DataQualityReport = Field(..., description="Input data quality assessment")
    explanation: str = Field(..., description="Human-readable summary of the fused assessment")
    operational_recommendation: str = Field(
        ..., description="Action recommendation based on risk level and data quality"
    )
    model_version: str = Field(
        "fusion-v1.0.0",
        description="Fusion layer version identifier"
    )
    governance_note: str = Field(
        "This risk_score is a composite index fusing multiple evidence sources. "
        "It is NOT a calibrated probability. Missing sources reduce evidence "
        "completeness, not the risk score itself.",
        description="Scientific governance disclaimer"
    )
