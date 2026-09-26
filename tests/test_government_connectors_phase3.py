"""
SIH26001 - Phase 3 Verification: Government Data Integrations
Tests:
1. IMDConnector Maharashtra district mapping and API key requirement
2. SACHET CAP connector provenance and zero-fabrication contract
3. CWC river flood connector contract
4. WRD dam telemetry connector
5. INCOIS coastal alert connector
6. Non-regression: Verify original NER imd_client.py is untouched and functional
"""

import pytest
import asyncio
from services.connectors.imd_connector import IMDConnector
from services.connectors.sachet_connector import SachetConnector
from services.connectors.cwc_connector import CWCConnector
from services.connectors.wrd_connector import WRDConnector
from services.connectors.incois_connector import INCOISConnector
from services.live_data.imd_client import IMDClient


def test_01_imd_maharashtra_connector():
    """Verify IMD connector maps all 36 districts and never invents data without API key."""
    async def _test():
        conn = IMDConnector()
        assert len(conn.MAHARASHTRA_IMD_CODES) == 36
        assert "pune" in conn.MAHARASHTRA_IMD_CODES
        assert "raigad" in conn.MAHARASHTRA_IMD_CODES

        # Query without key must return explicit UNAVAILABLE status
        res = await conn.fetch(district_id="raigad")
        assert res.success is False
        assert res.status == "UNAVAILABLE"
        assert res.provenance.status == "UNAVAILABLE"
        assert "IMD_API_KEY" in res.provenance.failure_reason

    asyncio.run(_test())


def test_02_sachet_cap_connector():
    """Verify SACHET connector returns UNAVAILABLE without token."""
    async def _test():
        conn = SachetConnector()
        res = await conn.fetch()
        assert res.success is False
        assert res.status == "UNAVAILABLE"
        assert "SACHET_AUTH_TOKEN" in res.provenance.failure_reason

    asyncio.run(_test())


def test_03_cwc_river_connector():
    """Verify CWC river flood connector returns UNAVAILABLE without key."""
    async def _test():
        conn = CWCConnector()
        res = await conn.fetch(basin="Krishna")
        assert res.success is False
        assert res.status == "UNAVAILABLE"
        assert "CWC_API_KEY" in res.provenance.failure_reason

    asyncio.run(_test())


def test_04_wrd_and_incois_health():
    """Verify WRD and INCOIS connectors health check metadata."""
    async def _test():
        wrd = WRDConnector()
        incois = INCOISConnector()
        w_health = await wrd.health_check()
        i_health = await incois.health_check()
        assert w_health["code"] == "WRD_MAHA"
        assert i_health["code"] == "INCOIS_MAHA"

    asyncio.run(_test())


def test_05_ner_imd_client_regression_preserved():
    """Verify the original NER IMD client was NOT modified or broken."""
    async def _test():
        ner_client = IMDClient()
        assert "guwahati" in ner_client.PILOT_DISTRICT_CODES
        assert "shillong" in ner_client.PILOT_DISTRICT_CODES
        assert "tawang" in ner_client.PILOT_DISTRICT_CODES
        # Running against NER location
        res = await ner_client.get_district_rainfall("shillong")
        assert res["source"] == "IMD"
        assert "observed_at" in res

    asyncio.run(_test())
