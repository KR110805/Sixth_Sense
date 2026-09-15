"""
SIH26001 - Phase 4.3: Specialized Environmental Analytical Agents & Super Agent Schemas
Common Pydantic contracts enforcing strict provenance, zero-fabrication boundaries,
and deterministic risk score preservation.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Literal
from pydantic import BaseModel, Field


class AgentSignal(BaseModel):
    """Specific physical signal evaluated by an agent."""
    name: str
    strength: Literal["HIGH", "MEDIUM", "LOW", "NONE"]
    evidence: str
    metric_value: Optional[float] = None
    units: Optional[str] = None


class AgentObservation(BaseModel):
    """Raw physical observation ingested by an agent."""
    parameter: str
    value: Any
    units: Optional[str] = None
    source: str
    timestamp: Optional[str] = None


class AgentEvidence(BaseModel):
    """
    Standardized output produced by every specialized environmental agent.
    Strictly preserves provenance and source status.
    """
    agent_name: str
    channel: str = Field(default="")
    status: Literal["AVAILABLE", "PARTIAL", "UNAVAILABLE", "ERROR"]
    location: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    source_status: Literal["AUTHENTIC", "RECONSTRUCTED", "SIMULATED", "UNAVAILABLE"]
    source_name: str = Field(default="")
    primary_finding: str = Field(default="")
    observations: List[Dict[str, Any]] = Field(default_factory=list)
    derived_features: List[str] = Field(default_factory=list)
    signals: List[Dict[str, Any]] = Field(default_factory=list)
    evidence_strength: Literal["HIGH", "MEDIUM", "LOW", "NONE"] = "NONE"
    data_completeness: float = Field(default=0.0, ge=0.0, le=100.0)
    limitations: List[str] = Field(default_factory=list)
    provenance: Dict[str, Any] = Field(default_factory=dict)

    def model_post_init(self, __context: Any) -> None:
        # Populate channel if empty
        if not self.channel:
            mapping = {
                "rainfall": "precipitation",
                "soil": "soil_wetness",
                "terrain": "terrain_morphometry",
                "satellite": "satellite_coherence",
                "historical": "historical_analogues",
                "sensor": "in_situ_sensors",
            }
            for k, v in mapping.items():
                if k in self.agent_name.lower():
                    self.channel = v
                    break
            if not self.channel:
                self.channel = self.agent_name.lower()

        # Populate source_name if empty
        if not self.source_name and self.provenance:
            self.source_name = self.provenance.get("source", "")

        # Populate primary_finding if empty
        if not self.primary_finding:
            if self.derived_features:
                self.primary_finding = self.derived_features[0]
            elif self.signals:
                self.primary_finding = self.signals[0].get("notes", "")
            elif self.source_status == "UNAVAILABLE":
                self.primary_finding = f"{self.agent_name} data unavailable for {self.location}."
            else:
                self.primary_finding = f"{self.agent_name} analysis complete."


class AgentContext(BaseModel):
    """
    Data envelope supplied to agents for analysis.
    Contains only grounded, verified physical measurements and records.
    """
    location: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    fused_features: Optional[Dict[str, Any]] = None
    environmental_record: Optional[Dict[str, Any]] = None
    sensor_readings: Optional[List[Dict[str, Any]]] = None
    historical_events: Optional[List[Dict[str, Any]]] = None
    risk_assessment: Optional[Dict[str, Any]] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class SuperAgentAnalysis(BaseModel):
    """
    Synthesized multi-channel correlation and uncertainty analysis.
    Does NOT calculate or alter the authoritative deterministic risk score.
    """
    summary: str
    dominant_signals: List[str] = Field(default_factory=list)
    supporting_signals: List[str] = Field(default_factory=list)
    conflicting_signals: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
    data_quality_summary: str
    risk_interpretation: str
    recommended_actions: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    provenance: List[Dict[str, Any]] = Field(default_factory=list)
    evidence_coverage_pct: float = Field(..., ge=0.0, le=100.0)
    channel_strengths: Dict[str, str] = Field(default_factory=dict)
    deterministic_risk_preserved: bool = True
    llm_used: bool = False

    @property
    def executive_summary(self) -> str:
        return self.summary


class CombinedAgentAnalysisResponse(BaseModel):
    """
    Complete analysis payload combining authoritative deterministic risk output,
    all six specialized analytical agent evidence models, and Super Agent synthesis.
    """
    location: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    risk_engine: Dict[str, Any]
    agents: Dict[str, AgentEvidence]
    super_agent: SuperAgentAnalysis

    @property
    def location_id(self) -> str:
        return self.location

    @property
    def specialized_agents(self) -> Dict[str, AgentEvidence]:
        return self.agents

    @property
    def super_agent_synthesis(self) -> SuperAgentAnalysis:
        return self.super_agent

    @property
    def deterministic_risk_assessment(self) -> Dict[str, Any]:
        return self.risk_engine
