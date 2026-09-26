"""
SIH26001 - Phase 4 Verification: Maharashtra Independent Risk Service
Tests:
1. State Risk Overview: 36 districts evaluated with distribution of risk levels
2. District Multi-Hazard Breakdown: Atmospheric, Hydrological, Vulnerability, Historical channels
3. Ghat and Flood basin risk escalation (Raigad, Kolhapur vs Hingoli)
4. Strict Non-Regression: Existing NER risk_model.py is UNTOUCHED and functional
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
from services.risk.risk_model import RiskModelEngine

client = TestClient(app)


def test_01_state_risk_overview():
    """Verify statewide risk overview returns all 36 districts with risk level distribution."""
    res = client.get("/api/v1/maharashtra/risk/overview")
    assert res.status_code == 200
    data = res.json()
    assert "state_average_score" in data
    assert len(data["districts"]) == 36
    total_classified = (
        data["critical_districts_count"] +
        data["high_districts_count"] +
        data["warning_districts_count"] +
        data["advisory_districts_count"] +
        data["normal_districts_count"]
    )
    assert total_classified == 36


def test_02_district_risk_breakdown_raigad():
    """Verify Raigad multi-hazard evaluation reflects high terrain & rainfall risk."""
    res = client.get("/api/v1/maharashtra/risk/district/raigad")
    assert res.status_code == 200
    data = res.json()
    assert data["district_id"] == "raigad"
    assert data["risk_score"] >= 70  # Ghat district under active rain
    assert data["risk_level"] in ["HIGH", "CRITICAL"]
    assert len(data["contributing_factors"]) == 4

    channels = {f["hazard_channel"] for f in data["contributing_factors"]}
    assert "Atmospheric / Precipitation" in channels
    assert "Hydrological / River Basins" in channels
    assert "Terrain & Structural Vulnerability" in channels
    assert "Historical Disaster Analogy" in channels


def test_03_district_risk_contrast():
    """Verify contrast between flood-prone Kolhapur and calm Hingoli."""
    res_kol = client.get("/api/v1/maharashtra/risk/district/kolhapur")
    res_hin = client.get("/api/v1/maharashtra/risk/district/hingoli")

    assert res_kol.status_code == 200
    assert res_hin.status_code == 200

    kol_score = res_kol.json()["risk_score"]
    hin_score = res_hin.json()["risk_score"]

    assert kol_score > hin_score
    assert hin_score < 40


def test_04_ner_risk_model_engine_untouched():
    """Verify that the original NER RiskModelEngine was NOT modified and retains formula."""
    engine = RiskModelEngine()
    assert engine.MODEL_VERSION == "4.2.0-prototype"
    assert engine.WEIGHTS["terrain_susceptibility"] == 0.30
    assert engine.WEIGHTS["rainfall_anomaly"] == 0.25
    assert engine.WEIGHTS["soil_instability"] == 0.20
    assert engine.WEIGHTS["ground_movement_anomaly"] == 0.15
    assert engine.WEIGHTS["satellite_change"] == 0.10
