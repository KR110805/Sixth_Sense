"""
SIH26001 - SACHET NDMA Common Alerting Protocol (CAP) Connector
Ingests national disaster alerts from SACHET (https://sachet.ndma.gov.in)
targeted for Maharashtra administrative zones.
"""

import os
import time
import httpx
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone

from .base import BaseConnector, ConnectorResult, ProvenanceMetadata


class SachetConnector(BaseConnector):
    """SACHET NDMA CAP XML/JSON alert connector."""

    FEED_URL = os.getenv("SACHET_FEED_URL", "https://sachet.ndma.gov.in/cap_feed")
    AUTH_TOKEN = os.getenv("SACHET_AUTH_TOKEN", "")

    def __init__(self, timeout: float = 5.0):
        super().__init__(
            name="SACHET NDMA Early Warning Feed",
            code="SACHET_MAHA",
            agency="National Disaster Management Authority (NDMA)",
            timeout=timeout,
        )

    async def fetch(self, **kwargs) -> ConnectorResult:
        now = datetime.now(timezone.utc)
        start_time = time.time()

        if not self.AUTH_TOKEN:
            latency_ms = int((time.time() - start_time) * 1000)
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=self.agency,
                    dataset_name=self.name,
                    status="UNAVAILABLE",
                    endpoint_url=self.FEED_URL,
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason="SACHET_AUTH_TOKEN not configured in environment.",
                ),
                data=None,
                error="SACHET_AUTH_TOKEN not configured",
            )

        headers = {"Authorization": f"Bearer {self.AUTH_TOKEN}", "Accept": "application/json"}
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(self.FEED_URL, headers=headers)
                latency_ms = int((time.time() - start_time) * 1000)
                if res.status_code == 200:
                    payload = res.json()
                    return ConnectorResult(
                        success=True,
                        status="AUTHENTIC",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="AUTHENTIC",
                            endpoint_url=self.FEED_URL,
                            observed_at=now,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                        ),
                        data={"active_cap_alerts": payload.get("alerts", [])},
                    )
                else:
                    return ConnectorResult(
                        success=False,
                        status="UNAVAILABLE",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="UNAVAILABLE",
                            endpoint_url=self.FEED_URL,
                            observed_at=None,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                            failure_reason=f"SACHET returned HTTP {res.status_code}",
                        ),
                        error=f"HTTP {res.status_code}",
                    )
        except Exception as exc:
            latency_ms = int((time.time() - start_time) * 1000)
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=self.agency,
                    dataset_name=self.name,
                    status="UNAVAILABLE",
                    endpoint_url=self.FEED_URL,
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason=f"SACHET endpoint unreachable: {str(exc)}",
                ),
                error=str(exc),
            )

    async def health_check(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "status": "AUTHENTIC" if self.AUTH_TOKEN else "UNAVAILABLE",
            "has_credentials": bool(self.AUTH_TOKEN),
        }
