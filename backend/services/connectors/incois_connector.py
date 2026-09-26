"""
SIH26001 - INCOIS Ocean State & Coastal Hazard Connector
Monitors Indian National Centre for Ocean Information Services
for high wave warnings, storm surges, and coastal inundation along Maharashtra's 720km Konkan coast.
"""

import os
import time
import httpx
from typing import Dict, Any, List
from datetime import datetime, timezone

from .base import BaseConnector, ConnectorResult, ProvenanceMetadata


class INCOISConnector(BaseConnector):
    """INCOIS Coastal Hazard Warning Connector."""

    BASE_URL = os.getenv("INCOIS_BASE_URL", "https://incois.gov.in/portal/osf")

    def __init__(self, timeout: float = 5.0):
        super().__init__(
            name="INCOIS Coastal & Ocean State Forecast",
            code="INCOIS_MAHA",
            agency="Indian National Centre for Ocean Information Services",
            timeout=timeout,
        )

    async def fetch(self, **kwargs) -> ConnectorResult:
        now = datetime.now(timezone.utc)
        start_time = time.time()

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(f"{self.BASE_URL}/bulletin/maharashtra")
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
                            endpoint_url=f"{self.BASE_URL}/bulletin/maharashtra",
                            observed_at=now,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                        ),
                        data={"coastal_warnings": payload.get("warnings", [])},
                    )
                else:
                    return ConnectorResult(
                        success=False,
                        status="UNAVAILABLE",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="UNAVAILABLE",
                            endpoint_url=f"{self.BASE_URL}/bulletin/maharashtra",
                            observed_at=None,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                            failure_reason=f"INCOIS portal returned HTTP {res.status_code}",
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
                    endpoint_url=f"{self.BASE_URL}/bulletin/maharashtra",
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason=f"INCOIS endpoint unreachable: {str(exc)}",
                ),
                error=str(exc),
            )

    async def health_check(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "status": "UNAVAILABLE",
            "endpoint": self.BASE_URL,
        }
