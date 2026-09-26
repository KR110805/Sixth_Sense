"""
SIH26001 - Phase 8 Verification: Operations, Resources & Critical Infrastructure
Tests:
1. Response Forces readiness: NDRF, SDRF, Coast Guard units
2. Critical Infrastructure: Dams, Level-1 Trauma hospitals, Bridges
3. Mobility Corridors: Mumbai-Pune Expressway, Samruddhi Mahamarg, NH-66
4. Crowd Intelligence: Pandharpur Wari, Shirdi Sai, Trimbakeshwar
5. Executive Situation Briefing
"""

import pytest
from fastapi.testclient import TestClient
import sys
import os

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from main import app

client = TestClient(app)


def test_01_response_forces_readiness():
    """Verify disaster response resources query returns NDRF and SDRF battalions."""
    res = client.get("/api/v1/maharashtra/operations/resources")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 3
    agencies = {f["agency"] for f in data}
    assert "NDRF" in agencies
    assert "SDRF" in agencies
    assert "Coast Guard" in agencies


def test_02_critical_infrastructure():
    """Verify state critical infrastructure query."""
    res = client.get("/api/v1/maharashtra/operations/infrastructure")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 3
    categories = {item["category"] for item in data}
    assert "DAM" in categories
    assert "HOSPITAL" in categories
    assert "BRIDGE" in categories


def test_03_transport_corridors():
    """Verify transport corridors with transit conditions."""
    res = client.get("/api/v1/maharashtra/operations/corridors")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 3
    names = {c["name"] for c in data}
    assert any("Mumbai-Pune" in n for n in names)
    assert any("Samruddhi" in n for n in names)


def test_04_crowd_intelligence():
    """Verify crowd density and pilgrimage corridors."""
    res = client.get("/api/v1/maharashtra/operations/crowd")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 3
    events = {e["event_name"] for e in data}
    assert any("Pandharpur" in ev for ev in events)


def test_05_executive_situation_brief():
    """Verify executive situation brief."""
    res = client.get("/api/v1/maharashtra/operations/situation-brief")
    assert res.status_code == 200
    data = res.json()
    assert "overallStatePosture" in data
    assert "activeDistrictsUnderWatch" in data
    assert "evacuationsOrdered" in data
