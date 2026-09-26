"""
SIH26001 - Maharashtra Water Resources Department (WRD) Dam & Reservoir Connector
Monitors real-time reservoir gross storage, live capacity percentage,
inflow, and discharge cusecs for major Maharashtra dams:
Koyna, Jayakwadi, Ujani, Totladoh, Bhatsa, Isapur, Khadakwasla, etc.
"""

import os
import time
import httpx
from typing import Dict, Any, List
from datetime import datetime, timezone

from .base import BaseConnector, ConnectorResult, ProvenanceMetadata


class WRDConnector(BaseConnector):
    """WRD Maharashtra Dam telemetry connector."""

    BASE_URL = os.getenv("WRD_API_BASE_URL", "https://wrd.maharashtra.gov.in/api/dams")

    def __init__(self, timeout: float = 6.0):
        super().__init__(
            name="Maharashtra Dam Storage & Discharge",
            code="WRD_MAHA",
            agency="Water Resources Department (WRD Maharashtra)",
            timeout=timeout,
        )

    async def fetch(self, **kwargs) -> ConnectorResult:
        now = datetime.now(timezone.utc)
        start_time = time.time()

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(self.BASE_URL)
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
                            endpoint_url=self.BASE_URL,
                            observed_at=now,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                        ),
                        data={"reservoirs": payload.get("dams", [])},
                    )
                else:
                    return ConnectorResult(
                        success=False,
                        status="UNAVAILABLE",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="UNAVAILABLE",
                            endpoint_url=self.BASE_URL,
                            observed_at=None,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                            failure_reason=f"WRD public portal returned HTTP {res.status_code}",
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
                    endpoint_url=self.BASE_URL,
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason=f"WRD endpoint unreachable: {str(exc)}",
                ),
                error=str(exc),
            )

    async def health_check(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "status": "UNAVAILABLE",
            "endpoint": self.BASE_URL,
            "note": "Public WRD scrape endpoint requires VPN/Intranet or open portal availability",
        }
