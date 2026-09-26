"""
SIH26001 - District Operations & Local Authority Dashboard Integration Tests
Tests:
1. District Overview retrieval (Pune talukas, active counts, risk score)
2. District Talukas retrieval (all 14 official Pune talukas with coordinates and hazards)
3. Incident local verification (VERIFIED / DISMISSED status update with officer note)
4. Incident escalation to State SEOC (escalated_to_state flag, reason, notifying authority)
5. Generic district fallback for any Maharashtra district (e.g., satara, kolhapur, thane)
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


def test_01_pune_district_overview():
    """Verify GET /api/v1/maharashtra/districts/pune/overview returns complete district data."""
    res = client.get("/api/v1/maharashtra/districts/pune/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["district_id"] == "pune"
    assert data["name"] == "Pune"
    assert data["division"].lower() == "pune"
    assert data["headquarters"] == "Pune"
    assert len(data["talukas"]) == 14
    assert data["risk_score"] > 0
    assert "active_incidents_count" in data
    assert "active_alerts_count" in data


def test_02_pune_talukas_official_structure():
    """Verify GET /api/v1/maharashtra/districts/pune/talukas returns 14 official Pune talukas."""
    res = client.get("/api/v1/maharashtra/districts/pune/talukas")
    assert res.status_code == 200
    talukas = res.json()
    assert len(talukas) == 14
    names = [t["name"] for t in talukas]
    assert "Haveli" in names
    assert "Pune City" in names
    assert "Maval" in names
    assert "Bhor" in names
    assert "Velhe" in names
    assert "Mulshi" in names
    assert "Baramati" in names
    assert "Khed" in names

    # Verify each taluka has valid coordinates and hazards
    for t in talukas:
        assert 17.0 <= t["latitude"] <= 20.0
        assert 73.0 <= t["longitude"] <= 75.5
        assert isinstance(t["primary_hazards"], list)
        assert len(t["primary_hazards"]) > 0


def test_03_incident_verification_workflow():
    """Verify local authority incident verification endpoint."""
    # 1. Create a fresh test incident
    payload = {
        "district_id": "pune",
        "taluka": "Maval",
        "title": "Suspected Rockfall Near Kamshet Tunnel",
        "hazard_type": "Landslide",
        "severity": "HIGH",
        "stage": "REPORTED",
        "latitude": 18.7550,
        "longitude": 73.5600,
        "location_name": "NH-48 Kamshet Bypass",
        "reporter_type": "CITIZEN",
        "description": "Loose rocks tumbling onto outer expressway lane.",
        "affected_population": 250,
        "casualties_count": 0,
    }
    create_res = client.post("/api/v1/maharashtra/incidents", json=payload)
    assert create_res.status_code == 201
    inc = create_res.json()
    inc_id = inc["id"]
    assert inc.get("verification_status") in ("UNVERIFIED", None)

    # 2. Verify incident by Taluka Tahsildar / DEOC Operator
    verify_res = client.post(
        f"/api/v1/maharashtra/incidents/{inc_id}/verify",
        json={
            "verification_status": "VERIFIED",
            "verified_by": "Maval Tahsildar Office / DEOC Duty Officer",
            "notes": "Talathi confirmed minor rock slide. 1 lane closed as precaution.",
        },
    )
    assert verify_res.status_code == 200
    updated = verify_res.json()
    assert updated["verification_status"] == "VERIFIED"
    assert updated["stage"] == "CONFIRMED"

    # 3. Dismiss another test incident
    payload_dismiss = {
        "district_id": "pune",
        "taluka": "Haveli",
        "title": "False Alarm Rumor of Dam Breach",
        "hazard_type": "Flood",
        "severity": "CRITICAL",
        "stage": "REPORTED",
        "latitude": 18.5204,
        "longitude": 73.8567,
        "location_name": "Mutha Riverbed",
        "reporter_type": "CITIZEN",
        "description": "WhatsApp rumor of sudden unannounced gate opening.",
        "affected_population": 0,
        "casualties_count": 0,
    }
    cr_res2 = client.post("/api/v1/maharashtra/incidents", json=payload_dismiss)
    inc2_id = cr_res2.json()["id"]

    dismiss_res = client.post(
        f"/api/v1/maharashtra/incidents/{inc2_id}/verify",
        json={
            "verification_status": "DISMISSED",
            "verified_by": "DEOC Pune Executive Magistrate",
            "notes": "Verified with Khadakwasla WRD Executive Engineer. Normal controlled discharge 12,400 cusecs. Rumor dismissed.",
        },
    )
    assert dismiss_res.status_code == 200
    updated2 = dismiss_res.json()
    assert updated2["verification_status"] == "DISMISSED"
    assert updated2["stage"] == "RESOLVED"


def test_04_incident_state_escalation():
    """Verify district-to-state incident escalation workflow."""
    payload = {
        "district_id": "pune",
        "taluka": "Bhor",
        "title": "Massive Varandha Ghat Escarpment Failure",
        "hazard_type": "Landslide",
        "severity": "CRITICAL",
        "stage": "CONFIRMED",
        "latitude": 18.1500,
        "longitude": 73.6200,
        "location_name": "SH-65 Varandha Pass Ch. 42",
        "reporter_type": "OFFICIAL",
        "description": "Large section of roadway sheared into ravine. Local JCBs insufficient. Heavy earthmovers and SDRF engineering platoon required.",
        "affected_population": 1200,
        "casualties_count": 0,
    }
    create_res = client.post("/api/v1/maharashtra/incidents", json=payload)
    inc_id = create_res.json()["id"]

    # Escalate to State SEOC
    esc_res = client.post(
        f"/api/v1/maharashtra/incidents/{inc_id}/escalate",
        json={
            "reason": "District earthmoving and rescue capacity exceeded. Requesting SDRF engineering platoon and SEOC inter-district diversion coordination.",
            "escalated_by": "District Collector & DM Pune",
        },
    )
    assert esc_res.status_code == 200
    escalated = esc_res.json()
    assert escalated["escalated_to_state"] is True
    assert "District earthmoving and rescue capacity exceeded" in escalated["escalation_reason"]


def test_05_other_districts_overview_fallback():
    """Verify GET /districts/{district_id}/overview works for other Maharashtra districts as well."""
    for dist_id in ["satara", "kolhapur", "raigad", "thane"]:
        res = client.get(f"/api/v1/maharashtra/districts/{dist_id}/overview")
        assert res.status_code == 200
        data = res.json()
        assert data["district_id"] == dist_id
        assert data["name"]
        assert len(data["talukas"]) > 0
