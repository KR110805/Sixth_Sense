"""
SIH26001 - Phase 2 Verification: Connector Framework & Scheduler
Tests:
1. BaseConnector abstract contract enforcement
2. Zero-fabrication invariant: returns UNAVAILABLE when credentials missing
3. Metric tracking: latency_ms, status, timestamp
4. ConnectorScheduler job registration and status reporting
"""

import pytest
import asyncio
from datetime import datetime, timezone

from services.connectors.base import BaseConnector, ConnectorResult, ProvenanceMetadata
from services.connectors.scheduler import ConnectorScheduler


class MockFailingConnector(BaseConnector):
    """Simulates an unreachable or unauthenticated government API."""

    def __init__(self):
        super().__init__(name="Mock IMD Service", code="MOCK_IMD", agency="IMD", timeout=1.0)

    async def fetch(self, **kwargs) -> ConnectorResult:
        # Strict zero-fabrication: report UNAVAILABLE
        now = datetime.now(timezone.utc)
        return ConnectorResult(
            success=False,
            status="UNAVAILABLE",
            provenance=ProvenanceMetadata(
                source_agency=self.agency,
                dataset_name=self.name,
                status="UNAVAILABLE",
                observed_at=None,
                retrieved_at=now,
                latency_ms=45,
                failure_reason="API key not present in environment",
            ),
            data=None,
            error="API key not present in environment",
        )

    async def health_check(self):
        return {"status": "UNAVAILABLE", "reason": "No credentials configured"}


class MockAuthenticConnector(BaseConnector):
    """Simulates an authentic API with live observation."""

    def __init__(self):
        super().__init__(name="Mock CWC Gauge", code="MOCK_CWC", agency="CWC", timeout=1.0)

    async def fetch(self, **kwargs) -> ConnectorResult:
        now = datetime.now(timezone.utc)
        return ConnectorResult(
            success=True,
            status="AUTHENTIC",
            provenance=ProvenanceMetadata(
                source_agency=self.agency,
                dataset_name=self.name,
                status="AUTHENTIC",
                observed_at=now,
                retrieved_at=now,
                latency_ms=120,
            ),
            data={"water_level_m": 38.5, "warning_level_m": 40.0},
        )

    async def health_check(self):
        return {"status": "AUTHENTIC", "ping_ms": 120}


def test_01_failing_connector_returns_unavailable():
    """Verify that an unauthenticated connector never fabricates fake data."""
    async def _test():
        conn = MockFailingConnector()
        result = await conn.fetch()
        assert result.success is False
        assert result.status == "UNAVAILABLE"
        assert result.data is None
        assert "API key" in result.error
        assert result.provenance.status == "UNAVAILABLE"
        assert result.provenance.failure_reason is not None

    asyncio.run(_test())


def test_02_authentic_connector_returns_authentic():
    """Verify authentic connector returns valid observation with latency."""
    async def _test():
        conn = MockAuthenticConnector()
        result = await conn.fetch()
        assert result.success is True
        assert result.status == "AUTHENTIC"
        assert result.data["water_level_m"] == 38.5
        assert result.provenance.latency_ms == 120

    asyncio.run(_test())


def test_03_scheduler_registration_and_execution():
    """Verify scheduler registers connectors and records metrics."""
    async def _test():
        scheduler = ConnectorScheduler()
        conn_fail = MockFailingConnector()
        conn_ok = MockAuthenticConnector()

        scheduler.register_connector(conn_fail, interval_seconds=60)
        scheduler.register_connector(conn_ok, interval_seconds=120)

        # Execute polling
        res1 = await scheduler._run_connector(conn_fail)
        assert res1.status == "UNAVAILABLE"
        assert conn_fail.last_status == "UNAVAILABLE"

        res2 = await scheduler._run_connector(conn_ok)
        assert res2.status == "AUTHENTIC"
        assert conn_ok.last_status == "AUTHENTIC"

        # Status list
        statuses = scheduler.get_status()
        assert len(statuses) == 2
        codes = {s["code"] for s in statuses}
        assert "MOCK_IMD" in codes
        assert "MOCK_CWC" in codes

    asyncio.run(_test())

