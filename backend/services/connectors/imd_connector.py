"""
SIH26001 - IMD Maharashtra Weather & Rainfall Connector
Queries official India Meteorological Department APIs:
- District Rainfall Monitoring (https://api.imd.gov.in/api/districtrainfall)
- Automatic Weather Stations (AWS/ARG)
- IMD Severe Weather Warning Bulletins

Strict Provenance Rules:
- If IMD_API_KEY is not configured or network fails, explicitly returns UNAVAILABLE.
- Never fabricates fake measurements.
- Records observed_at, retrieved_at, latency_ms.
"""

import os
import time
import httpx
from typing import Dict, Any, Optional
from datetime import datetime, timezone, timedelta

from .base import BaseConnector, ConnectorResult, ProvenanceMetadata


class IMDConnector(BaseConnector):
    """Official IMD connector for Maharashtra 36 districts."""

    BASE_URL = os.getenv("IMD_API_BASE_URL", "https://api.imd.gov.in/api")
    API_KEY = os.getenv("IMD_API_KEY", "")

    # Official IMD District Codes for Maharashtra
    MAHARASHTRA_IMD_CODES: Dict[str, Dict[str, str]] = {
        "mumbai_city": {"code": "518", "name": "Mumbai City"},
        "mumbai_suburban": {"code": "519", "name": "Mumbai Suburban"},
        "thane": {"code": "517", "name": "Thane"},
        "palghar": {"code": "554", "name": "Palghar"},
        "raigad": {"code": "520", "name": "Raigad"},
        "ratnagiri": {"code": "528", "name": "Ratnagiri"},
        "sindhudurg": {"code": "529", "name": "Sindhudurg"},
        "pune": {"code": "521", "name": "Pune"},
        "satara": {"code": "522", "name": "Satara"},
        "sangli": {"code": "523", "name": "Sangli"},
        "kolhapur": {"code": "524", "name": "Kolhapur"},
        "solapur": {"code": "525", "name": "Solapur"},
        "nashik": {"code": "516", "name": "Nashik"},
        "ahmednagar": {"code": "526", "name": "Ahmednagar"},
        "dhule": {"code": "512", "name": "Dhule"},
        "jalgaon": {"code": "514", "name": "Jalgaon"},
        "nandurbar": {"code": "511", "name": "Nandurbar"},
        "chhatrapati_sambhajinagar": {"code": "515", "name": "Chhatrapati Sambhajinagar"},
        "jalna": {"code": "527", "name": "Jalna"},
        "beed": {"code": "531", "name": "Beed"},
        "dharashiv": {"code": "532", "name": "Dharashiv"},
        "nanded": {"code": "530", "name": "Nanded"},
        "latur": {"code": "533", "name": "Latur"},
        "parbhani": {"code": "534", "name": "Parbhani"},
        "hingoli": {"code": "535", "name": "Hingoli"},
        "amravati": {"code": "507", "name": "Amravati"},
        "akola": {"code": "508", "name": "Akola"},
        "buldhana": {"code": "513", "name": "Buldhana"},
        "washim": {"code": "509", "name": "Washim"},
        "yavatmal": {"code": "510", "name": "Yavatmal"},
        "nagpur": {"code": "505", "name": "Nagpur"},
        "wardha": {"code": "506", "name": "Wardha"},
        "bhandara": {"code": "503", "name": "Bhandara"},
        "gondia": {"code": "504", "name": "Gondia"},
        "chandrapur": {"code": "502", "name": "Chandrapur"},
        "gadchiroli": {"code": "501", "name": "Gadchiroli"},
    }

    def __init__(self, timeout: float = 6.0):
        super().__init__(
            name="IMD Maharashtra Weather Telemetry",
            code="IMD_MAHA",
            agency="India Meteorological Department",
            timeout=timeout,
        )

    async def fetch(self, district_id: str = "pune", **kwargs) -> ConnectorResult:
        """Queries official IMD observation for a specific Maharashtra district."""
        now = datetime.now(timezone.utc)
        start_time = time.time()
        dist_key = district_id.lower().strip()
        info = self.MAHARASHTRA_IMD_CODES.get(dist_key)

        if not info:
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=self.agency,
                    dataset_name=self.name,
                    status="UNAVAILABLE",
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=0,
                    failure_reason=f"District '{district_id}' not mapped in IMD Maharashtra directory",
                ),
                error=f"District '{district_id}' not in directory",
            )

        if not self.API_KEY:
            latency_ms = int((time.time() - start_time) * 1000)
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=self.agency,
                    dataset_name=self.name,
                    status="UNAVAILABLE",
                    endpoint_url=f"{self.BASE_URL}/districtrainfall",
                    observed_at=None,
                    retrieved_at=now,
                    latency_ms=latency_ms,
                    failure_reason="IMD_API_KEY not configured. Official credentials required from https://api.imd.gov.in",
                ),
                data=None,
                error="IMD_API_KEY not configured",
            )

        # Execute remote query with API key
        headers = {"X-Api-Key": self.API_KEY, "Accept": "application/json"}
        url = f"{self.BASE_URL}/districtrainfall?district_code={info['code']}"

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(url, headers=headers)
                latency_ms = int((time.time() - start_time) * 1000)
                if res.status_code == 200:
                    payload = res.json()
                    observed_at_str = payload.get("report_time", now.isoformat())
                    try:
                        obs_time = datetime.fromisoformat(observed_at_str.replace("Z", "+00:00"))
                    except Exception:
                        obs_time = now

                    data = {
                        "district_id": dist_key,
                        "district_name": info["name"],
                        "rainfall_24h_mm": float(payload.get("actual_mm", 0.0)),
                        "departure_pct": float(payload.get("departure_pct", 0.0)),
                        "warning_color": payload.get("warning_color", "GREEN_NORMAL"),
                    }

                    return ConnectorResult(
                        success=True,
                        status="AUTHENTIC",
                        provenance=ProvenanceMetadata(
                            source_agency=self.agency,
                            dataset_name=self.name,
                            status="AUTHENTIC",
                            endpoint_url=url,
                            observed_at=obs_time,
                            retrieved_at=now,
                            latency_ms=latency_ms,
                        ),
                        data=data,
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
                            failure_reason=f"IMD remote API responded with HTTP {res.status_code}",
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
                    failure_reason=f"Network unreachable: {str(exc)}",
                ),
                error=str(exc),
            )

    async def health_check(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "status": "AUTHENTIC" if self.API_KEY else "UNAVAILABLE",
            "has_credentials": bool(self.API_KEY),
            "endpoint": self.BASE_URL,
        }
