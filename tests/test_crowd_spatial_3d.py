"""
SIH26001 - Crowd Spatial Intelligence & Google 3D Terrain Integration Tests
Validates spatial crowd zones, time slicing, bottleneck detection,
crowd-risk overlap, and 3D terrain profile data models.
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
from schemas.response_planning import (
    CrowdExposureLevel,
    CrowdZone,
    CrowdObservation,
    DisasterType,
)
from services.response_planning.crowd_model import (
    CrowdModel,
    point_in_polygon,
    PUNE_SPATIAL_CROWD_ZONES_DATA,
)
from services.response_planning.scenario_engine import ScenarioEngine, SimulationRequest

client = TestClient(app)


def test_crowd_zone_model_structure():
    """Verifies that CrowdZone instances have all required spatial and operational attributes."""
    zones = CrowdModel.get_crowd_zones(surge_pct=0.0, time_step="T+0")
    assert len(zones) >= 7

    zone_ids = [z.zone_id for z in zones]
    assert "zone-varandha-ghat" in zone_ids
    assert "zone-bhor-bazaar" in zone_ids
    assert "zone-shirwal-junction" in zone_ids
    assert "zone-mulshi-tamhini" in zone_ids
    assert "zone-alandi-ghat" in zone_ids

    varandha = next(z for z in zones if z.zone_id == "zone-varandha-ghat")
    assert varandha.taluka == "Bhor"
    assert len(varandha.polygon) >= 4
    assert len(varandha.center) == 2
    assert varandha.elevation_m > 800  # Mountain ghat elevation
    assert varandha.provenance == "SIMULATED"
    assert varandha.is_bottleneck is True
    assert varandha.trend == "INCREASING"
    assert len(varandha.time_slices) == 5


def test_spatial_point_in_polygon_containment():
    """Verifies the ray-casting point-in-polygon algorithm."""
    poly = [
        [18.145, 73.610],
        [18.168, 73.615],
        [18.172, 73.655],
        [18.148, 73.660],
        [18.145, 73.610],
    ]
    # Inside point near center
    inside_pt = [18.155, 73.635]
    assert point_in_polygon(inside_pt, poly) is True

    # Far away point outside polygon
    outside_pt = [18.528, 73.874]  # Central Pune
    assert point_in_polygon(outside_pt, poly) is False


def test_time_simulation_slicing():
    """Verifies that density and population increase dynamically from T+0 to T+60."""
    zones_t0 = CrowdModel.get_crowd_zones(surge_pct=0.0, time_step="T+0")
    zones_t60 = CrowdModel.get_crowd_zones(surge_pct=0.0, time_step="T+60")

    varandha_t0 = next(z for z in zones_t0 if z.zone_id == "zone-varandha-ghat")
    varandha_t60 = next(z for z in zones_t60 if z.zone_id == "zone-varandha-ghat")

    assert varandha_t60.estimated_people > varandha_t0.estimated_people
    assert varandha_t60.density_per_sq_m > varandha_t0.density_per_sq_m
    assert varandha_t60.density_level in [CrowdExposureLevel.HIGH, CrowdExposureLevel.CRITICAL]


def test_bottleneck_detection():
    """Verifies that narrow restricted corridors under high crowd are flagged as bottlenecks."""
    zones = CrowdModel.get_crowd_zones(surge_pct=0.0)
    bottlenecks = [z for z in zones if z.is_bottleneck]
    assert len(bottlenecks) >= 3

    bottleneck_ids = [z.zone_id for z in bottlenecks]
    assert "zone-varandha-ghat" in bottleneck_ids
    assert "zone-alandi-ghat" in bottleneck_ids

    alandi = next(z for z in zones if z.zone_id == "zone-alandi-ghat")
    assert alandi.density_level == CrowdExposureLevel.CRITICAL
    assert alandi.bottleneck_reason is not None


def test_route_exposure_spatial_polygon_intersection():
    """Verifies that route crossing Varandha ridge triggers high crowd exposure and bottleneck warning."""
    # SH-65 Varandha ridge pass waypoints
    ridge_waypoints = [
        [18.1472, 73.8441],
        [18.1550, 73.6350],  # Inside Varandha polygon
        [18.1820, 73.5820],
        [18.5284, 73.8739],
    ]
    eval_result = CrowdModel.evaluate_route_crowd_exposure(ridge_waypoints, surge_pct=0.0)
    assert eval_result["bottleneck_warning"] is True
    assert eval_result["exposure_level"] in [CrowdExposureLevel.MODERATE, CrowdExposureLevel.HIGH]
    assert any("Varandha" in name for name in eval_result["intersected_hotspots"])


def test_simulation_api_returns_spatial_crowd_zones():
    """Verifies that POST /api/v1/simulation/simulate returns populated crowd_zones."""
    payload = {
        "disaster_type": "LANDSLIDE",
        "district_id": "pune",
        "start_location_name": "Bhor Taluka Sub-District Hospital",
        "destination_name": "Bhor Government Polytechnic Relief Shelter",
        "mode": "EVACUATION",
        "blocked_route_ids": [],
    }
    response = client.post("/api/v1/simulation/simulate", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert "crowd_zones" in data
    assert len(data["crowd_zones"]) >= 7
    varandha_zone = next(z for z in data["crowd_zones"] if z["zone_id"] == "zone-varandha-ghat")
    assert varandha_zone["is_bottleneck"] is True
    assert varandha_zone["elevation_m"] == 845.0
    assert varandha_zone["provenance"] == "SIMULATED"
    assert "T+0" in varandha_zone["time_slices"]
    assert "T+60" in varandha_zone["time_slices"]
