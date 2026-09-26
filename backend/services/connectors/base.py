"""
SIH26001 - Master Data Connector Framework
Abstract base class and provenance contracts for all external government and agency feeds.

Non-Negotiable Provenance Rules:
1. Never fabricate fake live data.
2. If remote source is unconfigured (missing API key) or unreachable,
   explicitly return status='UNAVAILABLE' with detailed reason.
3. Every observation records:
   - source_agency
   - dataset_name
   - status ('AUTHENTIC', 'UNAVAILABLE', 'DEGRADED')
   - observed_at
   - retrieved_at
   - latency_ms
"""

import abc
import time
from typing import Dict, Any, Optional
from datetime import datetime, timezone
from pydantic import BaseModel, Field


class ProvenanceMetadata(BaseModel):
    source_agency: str
    dataset_name: str
    status: str = "UNAVAILABLE"  # AUTHENTIC, UNAVAILABLE, DEGRADED
    endpoint_url: Optional[str] = None
    retrieved_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    observed_at: Optional[datetime] = None
    latency_ms: Optional[int] = None
    failure_reason: Optional[str] = None


class ConnectorResult(BaseModel):
    success: bool
    status: str  # AUTHENTIC, UNAVAILABLE, DEGRADED
    provenance: ProvenanceMetadata
    data: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class BaseConnector(abc.ABC):
    """
    Abstract interface for all government live data ingestion clients.
    """

    def __init__(self, name: str, code: str, agency: str, timeout: float = 6.0):
        self.name = name
        self.code = code
        self.agency = agency
        self.timeout = timeout
        self.last_sync_at: Optional[datetime] = None
        self.last_status: str = "UNAVAILABLE"
        self.last_latency_ms: Optional[int] = None
        self.last_error: Optional[str] = None

    @abc.abstractmethod
    async def fetch(self, **kwargs) -> ConnectorResult:
        """
        Executes query to the agency endpoint.
        Returns ConnectorResult with authentic data or explicit UNAVAILABLE status.
        """
        pass

    @abc.abstractmethod
    async def health_check(self) -> Dict[str, Any]:
        """
        Checks connectivity and credential readiness.
        """
        pass

    def record_metrics(self, status: str, latency_ms: int, error: Optional[str] = None):
        """Updates internal operational metrics."""
        self.last_sync_at = datetime.now(timezone.utc)
        self.last_status = status
        self.last_latency_ms = latency_ms
        self.last_error = error
