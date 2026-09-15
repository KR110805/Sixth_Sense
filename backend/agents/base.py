"""
SIH26001 - Phase 4.3: Base Environmental Agent Abstract Interface
Defines common lifecycle and validation methods for specialized analytical agents.
"""

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .schemas import AgentEvidence, AgentContext


class BaseEnvironmentalAgent(ABC):
    """
    Abstract base class for all specialized environmental agents.
    Enforces common analytical contract and provenance transparency.
    """

    def __init__(self, name: str):
        self.name = name

    @abstractmethod
    async def analyze(self, context: AgentContext) -> AgentEvidence:
        """
        Executes domain-specific physical analysis against grounded context data.
        Must return a structured AgentEvidence object.
        """
        pass

    def build_empty_evidence(
        self,
        location: str,
        status: str = "UNAVAILABLE",
        source_status: str = "UNAVAILABLE",
        reason: str = "No data available",
        limitations: Optional[List[str]] = None,
    ) -> AgentEvidence:
        """Constructs safe default AgentEvidence for missing or unavailable data channels."""
        limits = limitations or []
        if reason and reason not in limits:
            limits.append(reason)
        return AgentEvidence(
            agent_name=self.name,
            status=status,
            location=location,
            timestamp=datetime.now(timezone.utc),
            source_status=source_status,
            observations=[],
            derived_features=[],
            signals=[],
            evidence_strength="NONE",
            data_completeness=0.0,
            limitations=limits,
            provenance={
                "source": "UNKNOWN",
                "source_status": source_status,
                "acquisition": "NONE",
                "processing": "channel_unavailable",
            },
        )
