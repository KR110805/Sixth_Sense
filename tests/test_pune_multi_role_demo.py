"""
SIH26001 - Automated Test Suite: Pune Multi-Role Mobile Disaster Response & Demo Protocol
Verifies:
1. Preset scenario discovery (Earthquake, Flood, Landslide, Cloudburst)
2. Scenario initialization and central incident creation
3. Role-differentiated dashboard responses (Citizen, Police, Rescue Team)
4. Citizen safety confirmation ('I AM SAFE')
5. Citizen distress SOS creation ('I NEED HELP') and coordinate propagation
6. Police crowd hotspot inspection and task lifecycle (ASSIGNED -> IN_PROGRESS -> COMPLETED)
7. Rescue mission acceptance, on-site arrival, and extrication completion
8. Tactical navigation route extraction (Recommended vs. Alternate vs. Blocked)
9. Role-based access control (RBAC) rejection of unauthorized role headers
10. Complete demo reset transaction (cleans up demo state and central incident)
11. Disaster Copilot grounding in active demo protocol state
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
from services.demo_protocol_service import DemoProtocolService

client = TestClient(app)


@pytest.fixture(autouse=True)
def cleanup_demo_state():
    """Ensure clean demo state before and after each test."""
    DemoProtocolService.reset_scenario()
    yield
    DemoProtocolService.reset_scenario()


def test_01_get_demo_presets():
    """Verify pre-configured disaster presets exist."""
    res = client.get("/api/v1/demo/presets")
    assert res.status_code == 200
    presets = res.json()
    assert len(presets) >= 4
    disaster_types = [p["disaster_type"] for p in presets]
    assert "EARTHQUAKE" in disaster_types
    assert "FLOOD" in disaster_types
    assert "LANDSLIDE" in disaster_types
    assert "CLOUDBURST" in disaster_types


def test_02_start_demo_scenario():
    """Verify operator start transaction creates scenario and central incident."""
    payload = {
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
        "district_id": "pune",
        "latitude": 18.5074,
        "longitude": 73.8077,
        "radius_meters": 2500.0,
        "severity": "CRITICAL",
        "affected_population": 1000,
        "trapped_people": 25,
        "crowd_density": "HIGH",
        "road_conditions": "PARTIALLY_BLOCKED",
    }
    res = client.post("/api/v1/demo/scenarios", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["status"] == "RUNNING"
    assert data["disaster_type"] == "EARTHQUAKE"
    assert data["location_name"] == "Kothrud"
    assert data["provenance"] == "SIMULATED"
    assert "incident_id" in data

    # Verify central incident is listed in Maharashtra incidents
    inc_res = client.get("/api/v1/maharashtra/incidents?district_id=pune")
    assert inc_res.status_code == 200
    incidents = inc_res.json()
    found = any(i["id"] == data["incident_id"] for i in incidents)
    assert found, "Demo incident must be registered in central Maharashtra incident stream"


def test_03_citizen_role_workflow():
    """Verify citizen receives instructions, can mark safe, and can trigger SOS."""
    # 1. Start earthquake scenario
    client.post("/api/v1/demo/scenarios", json={
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
        "severity": "CRITICAL",
        "trapped_people": 25,
    })

    # 2. Citizen checks status
    res = client.get("/api/v1/mobile/citizen/status?citizen_id=DEMO-CITIZEN-01")
    assert res.status_code == 200
    c_data = res.json()
    assert c_data["has_active_emergency"] is True
    assert c_data["scenario"]["disaster_type"] == "EARTHQUAKE"
    assert len(c_data["safety_instructions"]) > 0
    assert c_data["nearest_safe_location"] is not None

    # 3. Citizen marks SAFE
    safe_res = client.post("/api/v1/mobile/citizen/safe", json={
        "citizen_id": "DEMO-CITIZEN-01",
        "location_name": "Kothrud Sports Complex",
    })
    assert safe_res.status_code == 200
    assert safe_res.json()["status"] == "SUCCESS"

    # 4. Another citizen triggers SOS
    sos_payload = {
        "citizen_id": "DEMO-CITIZEN-02",
        "citizen_name": "Rohan Deshmukh",
        "latitude": 18.5085,
        "longitude": 73.8095,
        "location_name": "Karve Road Society, Kothrud",
        "trapped_count": 2,
        "details": "Stairwell collapsed, 2 people trapped on 3rd floor",
    }
    sos_res = client.post("/api/v1/mobile/citizen/sos", json=sos_payload)
    assert sos_res.status_code == 201
    sos_data = sos_res.json()
    assert sos_data["status"] == "REPORTED"
    assert sos_data["trapped_count"] == 2
    assert sos_data["provenance"] == "SIMULATED"


def test_04_police_role_workflow():
    """Verify police overview, crowd hotspots, and task lifecycle."""
    client.post("/api/v1/demo/scenarios", json={
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
        "severity": "CRITICAL",
    })

    # 1. Police overview
    res = client.get("/api/v1/mobile/police/overview")
    assert res.status_code == 200
    p_data = res.json()
    assert p_data["has_active_emergency"] is True
    assert len(p_data["crowd_hotspots"]) > 0
    assert len(p_data["active_tasks"]) >= 3

    task_id = p_data["active_tasks"][0]["id"]

    # 2. Police acknowledges task
    ack_res = client.post(f"/api/v1/mobile/police/tasks/{task_id}/acknowledge")
    assert ack_res.status_code == 200
    assert ack_res.json()["status"] == "IN_PROGRESS"

    # 3. Police completes task
    comp_res = client.post(f"/api/v1/mobile/police/tasks/{task_id}/complete")
    assert comp_res.status_code == 200
    assert comp_res.json()["status"] == "COMPLETED"


def test_05_rescue_team_workflow():
    """Verify rescue mission overview, acceptance, arrival, and completion."""
    client.post("/api/v1/demo/scenarios", json={
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
        "severity": "CRITICAL",
        "trapped_people": 25,
    })

    # 1. Rescue overview
    res = client.get("/api/v1/mobile/rescue/overview")
    assert res.status_code == 200
    r_data = res.json()
    assert r_data["has_active_emergency"] is True
    assert len(r_data["active_missions"]) >= 2
    assert r_data["total_victims_requiring_aid"] > 0

    mission_id = r_data["active_missions"][0]["id"]

    # 2. Check tactical route
    route_res = client.get(f"/api/v1/mobile/rescue/missions/{mission_id}/route")
    assert route_res.status_code == 200
    route_data = route_res.json()
    assert "recommended_route" in route_data
    assert "alternate_route" in route_data
    assert "blocked_segments" in route_data

    # 3. Accept mission (moves to RESPONDING)
    acc_res = client.post(f"/api/v1/mobile/rescue/missions/{mission_id}/accept")
    assert acc_res.status_code == 200
    assert acc_res.json()["status"] == "RESPONDING"

    # 4. Arrived on site
    arr_res = client.post(f"/api/v1/mobile/rescue/missions/{mission_id}/arrived")
    assert arr_res.status_code == 200
    assert arr_res.json()["status"] == "ARRIVED"

    # 5. Complete extrication
    comp_res = client.post(f"/api/v1/mobile/rescue/missions/{mission_id}/complete")
    assert comp_res.status_code == 200
    assert comp_res.json()["status"] == "RESCUE_COMPLETE"


def test_06_role_based_access_rejection():
    """Verify unauthorized role cannot access protected role endpoints."""
    # Citizen trying to call police operational endpoints with explicit citizen role header
    res = client.get("/api/v1/mobile/police/overview", headers={"x-demo-role": "CITIZEN"})
    assert res.status_code == 403

    # Citizen trying to modify rescue mission
    res2 = client.post("/api/v1/mobile/rescue/missions/MSN-PUN-001/accept", headers={"x-demo-role": "CITIZEN"})
    assert res2.status_code == 403


def test_07_demo_reset_clears_incident():
    """Verify reset removes demo scenario and cleans up central incident stream."""
    start_res = client.post("/api/v1/demo/scenarios", json={
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
    })
    inc_id = start_res.json()["incident_id"]

    # Verify incident exists
    res = client.get("/api/v1/maharashtra/incidents?district_id=pune")
    assert any(i["id"] == inc_id for i in res.json())

    # Reset
    reset_res = client.post("/api/v1/demo/scenarios/reset")
    assert reset_res.status_code == 200
    assert reset_res.json()["status"] == "SUCCESS"

    # Verify scenario is now idle/none
    active_res = client.get("/api/v1/demo/scenarios/active")
    assert active_res.status_code == 200
    assert active_res.json() is None

    # Verify incident is purged from active incidents
    res_after = client.get("/api/v1/maharashtra/incidents?district_id=pune")
    assert not any(i["id"] == inc_id for i in res_after.json()), "Demo incident must be removed after reset"


def test_08_copilot_demo_grounding():
    """Verify Disaster Copilot answers queries based on active demo state."""
    client.post("/api/v1/demo/scenarios", json={
        "disaster_type": "EARTHQUAKE",
        "location_name": "Kothrud",
        "severity": "CRITICAL",
        "trapped_people": 25,
    })

    # Query in English
    copilot_res = client.post("/api/v1/maharashtra/copilot/query", json={
        "query": "What is happening in Kothrud?",
        "language": "en",
    })
    assert copilot_res.status_code == 200
    reply = copilot_res.json()["reply"]
    assert "Kothrud" in reply or "kothrud" in reply.lower()
    assert "EARTHQUAKE" in reply
    assert "25" in reply or "trapped" in reply.lower()

    # Query in Marathi
    copilot_mr = client.post("/api/v1/maharashtra/copilot/query", json={
        "query": "कोथरूड आपत्ती आणि बचाव स्थिती काय आहे?",
        "language": "mr",
    })
    assert copilot_mr.status_code == 200
    reply_mr = copilot_mr.json()["reply"]
    assert "कोथरूड" in reply_mr or "EARTHQUAKE" in reply_mr
