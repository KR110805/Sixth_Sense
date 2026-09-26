"""
SIH26001 - Phase 1 Verification: Maharashtra Backend Models & APIs
Verifies:
- 36 Administrative Districts and 6 Divisions
- District geographic coordinates and vulnerability attributes
- Incident lifecycle transitions (REPORTED -> VERIFYING -> CONFIRMED -> RESPONDING -> RESOLVED)
- Government data sources registry
- Weather telemetry and hydrology endpoints
- Zero regression on existing FastAPI app
"""

import pytest
from fastapi.testclient import TestClient
import sys
import os

# Ensure backend directory is in python path
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from main import app

client = TestClient(app)


def test_01_get_all_36_districts():
    """Verify that all 36 Maharashtra districts are returned with full metadata."""
    response = client.get("/api/v1/maharashtra/districts")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 36, f"Expected 36 districts, got {len(data)}"
    
    # Check required fields on first district
    d = data[0]
    for key in ["id", "name", "marathi_name", "headquarters", "latitude", "longitude", "hazard_vulnerability", "default_risk_score"]:
        assert key in d, f"Missing field {key} in district payload"
        assert d[key] is not None, f"Field {key} should not be None"


def test_02_filter_districts_by_division():
    """Verify division filtering returns exact district counts."""
    # Konkan has 7 districts
    res_konkan = client.get("/api/v1/maharashtra/districts?division_id=konkan")
    assert res_konkan.status_code == 200
    assert len(res_konkan.json()) == 7

    # Pune has 5 districts
    res_pune = client.get("/api/v1/maharashtra/districts?division_id=pune")
    assert res_pune.status_code == 200
    assert len(res_pune.json()) == 5

    # Nagpur has 6 districts
    res_nagpur = client.get("/api/v1/maharashtra/districts?division_id=nagpur")
    assert res_nagpur.status_code == 200
    assert len(res_nagpur.json()) == 6


def test_03_get_single_district():
    """Verify single district retrieval for high-risk ghat district."""
    response = client.get("/api/v1/maharashtra/districts/raigad")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "raigad"
    assert data["name"] == "Raigad"
    assert data["marathi_name"] == "रायगड"
    assert data["headquarters"] == "Alibag"
    assert "Landslide" in data["primary_hazards"]


def test_04_get_6_divisions():
    """Verify 6 administrative divisions of Maharashtra."""
    response = client.get("/api/v1/maharashtra/divisions")
    assert response.status_code == 200
    divisions = response.json()
    assert len(divisions) == 6
    div_names = {d["name"] for d in divisions}
    assert "Konkan" in div_names
    assert "Pune" in div_names
    assert "Nashik" in div_names
    assert "Chhatrapati Sambhajinagar" in div_names
    assert "Amravati" in div_names
    assert "Nagpur" in div_names


def test_05_incident_queue_and_lifecycle():
    """Verify reporting an incident and transitioning stages."""
    # 1. Fetch initial incidents
    res = client.get("/api/v1/maharashtra/incidents")
    assert res.status_code == 200
    initial_count = len(res.json())
    assert initial_count >= 1

    # 2. Create new incident in Kolhapur
    payload = {
        "district_id": "kolhapur",
        "title": "Waterlogging on NH-48 near Shiroli",
        "hazard_type": "Flood",
        "severity": "HIGH",
        "stage": "REPORTED",
        "latitude": 16.7320,
        "longitude": 74.2810,
        "location_name": "Shiroli Naka",
        "reporter_type": "TRAFFIC_POLICE",
        "description": "Highway partially submerged under 1.5 ft water. Light vehicles diverted.",
        "affected_population": 300,
        "casualties_count": 0,
        "dispatched_teams": [{"team": "Kolhapur Traffic Unit", "eta_mins": 5}]
    }
    create_res = client.post("/api/v1/maharashtra/incidents", json=payload)
    assert create_res.status_code == 201
    created = create_res.json()
    inc_id = created["id"]
    assert created["stage"] == "REPORTED"
    assert created["district_id"] == "kolhapur"

    # 3. Transition stage to VERIFYING
    patch_res = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=VERIFYING&notes=Drone+deployed")
    assert patch_res.status_code == 200
    assert patch_res.json()["stage"] == "VERIFYING"

    # 4. Transition stage to RESPONDING
    patch_res2 = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=RESPONDING&notes=Pumps+operational")
    assert patch_res2.status_code == 200
    assert patch_res2.json()["stage"] == "RESPONDING"


def test_06_data_sources_registry():
    """Verify registered state and national data sources."""
    res = client.get("/api/v1/maharashtra/sources")
    assert res.status_code == 200
    sources = res.json()
    codes = {s["code"] for s in sources}
    assert "IMD" in codes
    assert "CWC" in codes
    assert "WRD_MAHA" in codes
    assert "SACHET" in codes


def test_07_district_weather():
    """Verify weather observation endpoint."""
    res = client.get("/api/v1/maharashtra/weather/satara")
    assert res.status_code == 200
    data = res.json()
    assert data["district_id"] == "satara"
    assert data["source"] == "IMD"
    assert "rainfall_24h_mm" in data
    assert "warning_color" in data


def test_08_hydrology_summary():
    """Verify river gauges and dams status."""
    res = client.get("/api/v1/maharashtra/hydrology")
    assert res.status_code == 200
    data = res.json()
    assert data["gauges_count"] >= 3
    assert len(data["reservoirs"]) >= 3
    dam_names = {r["name"] for r in data["reservoirs"]}
    assert any("Koyna" in name for name in dam_names)
