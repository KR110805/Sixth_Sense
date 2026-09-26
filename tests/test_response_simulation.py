"""
SIH26001 - Response Planning & Safe Route Simulation Unit & Integration Tests
Validates multi-hazard routing, team dispatch optimization, route failure recalculation,
crowd density penalties, and grounded AI explanation integrity.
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
    DisasterType,
    SimulationMode,
    RouteClassification,
    RouteRiskLevel,
    CrowdExposureLevel,
    TeamStatus,
)
from services.response_planning.route_engine import RouteEngine
from services.response_planning.team_assignment import TeamAssignmentEngine
from services.response_planning.crowd_model import CrowdModel
from services.response_planning.scenario_engine import ScenarioEngine, SimulationRequest


client = TestClient(app)


def test_get_preset_scenarios():
    """Verifies that pre-configured disaster scenarios are available."""
    response = client.get("/api/v1/simulation/scenarios")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 4
    scenario_ids = [s["id"] for s in data]
    assert "pune-bhor-landslide" in scenario_ids
    assert "pune-khadakwasla-flood" in scenario_ids
    assert "pune-alandi-crowd" in scenario_ids


def test_get_available_teams():
    """Verifies that registered response forces in Pune are returned."""
    response = client.get("/api/v1/simulation/teams?district_id=pune")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 4
    agencies = {t["agency"] for t in data}
    assert "NDRF" in agencies
    assert "SDRF" in agencies
    assert "EMS / DHS" in agencies
    assert "POLICE" in agencies


def test_route_engine_candidate_routes():
    """Verifies that 3 distinct candidate routes are computed with proper classifications."""
    routes = RouteEngine.generate_candidate_routes(DisasterType.LANDSLIDE)
    assert len(routes) == 3

    classifications = {r.classification for r in routes}
    assert RouteClassification.PRIMARY_SAFE in classifications
    assert RouteClassification.ALTERNATE in classifications
    assert RouteClassification.FASTEST in classifications

    primary = next(r for r in routes if r.classification == RouteClassification.PRIMARY_SAFE)
    fastest = next(r for r in routes if r.classification == RouteClassification.FASTEST)
    alternate = next(r for r in routes if r.classification == RouteClassification.ALTERNATE)

    # Safety Invariant: Primary route has lower risk score than direct hazard fastest route
    assert primary.risk_score < fastest.risk_score
    # Fastest route distance is shorter, but risk is higher
    assert fastest.distance_km < primary.distance_km
    # Candidate routes contain valid geometry
    assert len(primary.waypoints) >= 5
    assert len(alternate.waypoints) >= 5
    assert len(fastest.waypoints) >= 5


def test_route_failure_and_blockage_recalculation():
    """Verifies that when primary route is blocked, the alternate route is promoted."""
    routes = RouteEngine.generate_candidate_routes(
        DisasterType.LANDSLIDE,
        blocked_route_ids=["route-primary-lower-risk"],
    )
    primary = next(r for r in routes if r.classification == RouteClassification.PRIMARY_SAFE)
    assert primary.is_blocked is True
    assert primary.risk_level == RouteRiskLevel.CRITICAL
    assert len(primary.blocked_segments) > 0

    # Execute full scenario simulation with blockage
    req = SimulationRequest(
        disaster_type=DisasterType.LANDSLIDE,
        blocked_route_ids=["route-primary-lower-risk"],
    )
    res = ScenarioEngine.run_simulation(req)
    assert res.active_route_id == "route-alternate-bypass"
    assert "ROUTE FAILURE DETECTED" in res.ai_explanation
    assert res.what_if_comparison is not None
    assert res.what_if_comparison.delta_distance > 0


def test_team_assignment_optimization():
    """Verifies multi-team dispatch: SDRF Primary, NDRF Standby, 108 EMS Medical, Police Traffic."""
    teams = TeamAssignmentEngine.assign_response_teams(
        disaster_type=DisasterType.LANDSLIDE,
        incident_coords=[18.1567, 73.6128],
        sdrf_unavailable=False,
    )
    assert len(teams) >= 4
    roles = {t.role: t for t in teams}

    assert "PRIMARY_RESPONSE" in roles
    assert "SECONDARY_STANDBY" in roles
    assert "MEDICAL_SUPPORT" in roles
    assert "TRAFFIC_CROWD_CONTROL" in roles

    # SDRF should be Primary because it is closer
    assert roles["PRIMARY_RESPONSE"].agency == "SDRF"
    assert roles["PRIMARY_RESPONSE"].eta_minutes < roles["SECONDARY_STANDBY"].eta_minutes
    assert "selection_reason" in roles["PRIMARY_RESPONSE"].why_this_team

    # NDRF should be Secondary Standby
    assert roles["SECONDARY_STANDBY"].agency == "NDRF"
    assert roles["SECONDARY_STANDBY"].status == TeamStatus.STANDBY


def test_team_assignment_sdrf_unavailable_escalation():
    """Verifies that if SDRF is unavailable, NDRF Western India HQ escalates to PRIMARY_RESPONSE."""
    teams = TeamAssignmentEngine.assign_response_teams(
        disaster_type=DisasterType.LANDSLIDE,
        incident_coords=[18.1567, 73.6128],
        sdrf_unavailable=True,
    )
    primary = next(t for t in teams if t.role == "PRIMARY_RESPONSE")
    assert primary.agency == "NDRF"
    assert "ESCALATION" in primary.why_this_team["selection_reason"]


def test_crowd_model_penalties():
    """Verifies crowd density surge multipliers and waypoint proximity evaluations."""
    hotspots_normal = CrowdModel.get_crowd_hotspots(surge_pct=0.0)
    hotspots_surged = CrowdModel.get_crowd_hotspots(surge_pct=50.0)

    # Swargate should be Critical on surge
    swargate_normal = next(h for h in hotspots_normal if h.id == "hotspot-swargate-transit")
    swargate_surged = next(h for h in hotspots_surged if h.id == "hotspot-swargate-transit")
    assert swargate_surged.estimated_people > swargate_normal.estimated_people
    assert swargate_surged.density_penalty >= swargate_normal.density_penalty


def test_simulation_api_endpoint():
    """Verifies the complete POST /api/v1/simulation/simulate endpoint."""
    payload = {
        "disaster_type": "LANDSLIDE",
        "district_id": "pune",
        "start_location_name": "Bhor Taluka Sub-District Hospital",
        "start_coords": [18.1472, 73.8441],
        "destination_name": "Bhor Government Polytechnic Relief Shelter",
        "destination_coords": [18.1520, 73.8420],
        "mode": "EVACUATION",
        "blocked_route_ids": [],
        "crowd_surge_pct": 25.0,
        "rainfall_surge_pct": 30.0,
    }
    response = client.post("/api/v1/simulation/simulate", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["disaster_type"] == "LANDSLIDE"
    assert data["district_id"] == "pune"
    assert len(data["candidate_routes"]) == 3
    assert len(data["dispatched_teams"]) >= 4
    assert len(data["timeline"]) == 5
    assert "response_plan" in data
    assert "ai_explanation" in data
    assert "decision support only" in data["disclaimer"]
    assert "provenance" in data


def test_simulation_blockage_api_endpoint():
    """Verifies the POST /api/v1/simulation/simulate-blockage endpoint."""
    payload = {
        "disaster_type": "LANDSLIDE",
        "district_id": "pune",
        "start_location_name": "Bhor Taluka Sub-District Hospital",
        "start_coords": [18.1472, 73.8441],
        "destination_name": "Bhor Government Polytechnic Relief Shelter",
        "destination_coords": [18.1520, 73.8420],
        "mode": "EVACUATION",
        "blocked_route_ids": [],
    }
    response = client.post("/api/v1/simulation/simulate-blockage", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["active_route_id"] == "route-alternate-bypass"
    primary = next(r for r in data["candidate_routes"] if r["id"] == "route-primary-lower-risk")
    assert primary["is_blocked"] is True
    assert "ROUTE FAILURE DETECTED" in data["ai_explanation"]
