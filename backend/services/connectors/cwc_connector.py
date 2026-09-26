"""
SIH26001 - Central Water Commission (CWC) River Flood Connector
Queries official CWC flood forecast and river gauge telemetry
for major Maharashtra river basins: Krishna, Godavari, Tapi, Wardha-Wainganga.
"""

import os
import time
import httpx
from typing import Dict, Any, List
from datetime import datetime, timezone

from .base import BaseConnector, ConnectorResult, ProvenanceMetadata


class CWCConnector(BaseConnector):
    """Official CWC Flood Forecasting client."""

    BASE_URL = os.getenv("CWC_API_BASE_URL", "https://ffs.india-water.gov.in/api")
    AUTH_KEY = os.getenv("CWC_API_KEY", "")

    def __init__(self, timeout: float = 6.0):
        super().__init__(
            name="CWC River Flood Telemetry",
            code="CWC_MAHA",
            agency="Central Water Commission",
            timeout=timeout,
        )

    async def fetch(self, basin: str = "Krishna", **kwargs) -> ConnectorResult:
        now = datetime.now(timezone.utc)
        start_time = time.time()

        if not self.AUTH_KEY:
            latency_ms = int((time.time() - start_time) * 1000)
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=self.agency,
                    dataset_name=self.name,
                    status="UNAVAILABLE",
                    endpoint_url=f"{self.BASE_URL}/flood-monitoring",
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason="CWC_API_KEY not configured. Official credentials required for live river telemetry.",
                ),
                data=None,
                error="CWC_API_KEY not configured",
            )

        headers = {"X-API-KEY": self.AUTH_KEY, "Accept": "application/json"}
        url = f"{self.BASE_URL}/flood-monitoring/state/maharashtra"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(url, headers=headers)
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
                            endpoint_url=url,
                            observed_at=now,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                        ),
                        data={"gauges": payload.get("data", [])},
                    )
                else:
                    return ConnectorResult(
                        success=False,
                        status="UNAVAILABLE",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="UNAVAILABLE",
                            endpoint_url=url,
                            observed_at=None,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                            failure_reason=f"CWC returned HTTP {res.status_code}",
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
                    endpoint_url=url,
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason=f"CWC network error: {str(exc)}",
                ),
                error=str(exc),
            )

    async def health_check(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "status": "AUTHENTIC" if self.AUTH_KEY else "UNAVAILABLE",
            "has_credentials": bool(self.AUTH_KEY),
        }
