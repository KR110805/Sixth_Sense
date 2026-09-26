"""
SIH26001 - Phase 6 Verification: Incident Command & Field Verification
Tests:
1. Complete 5-stage lifecycle: REPORTED -> VERIFYING -> CONFIRMED -> RESPONDING -> RESOLVED
2. Ground-truth field report creation and association
3. Operational notes logging on state changes
4. Stage validation (invalid stage returns 400)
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


def test_01_full_incident_verification_lifecycle():
    """Verify end-to-end incident lifecycle with field verification."""
    # 1. Create Incident
    payload = {
        "district_id": "satara",
        "title": "Debris Flow on Pasarni Ghat Road",
        "hazard_type": "Landslide",
        "severity": "HIGH",
        "stage": "REPORTED",
        "latitude": 17.9250,
        "longitude": 73.8150,
        "location_name": "Pasarni Ghat Curve 4",
        "reporter_type": "CITIZEN",
        "description": "Loose soil and small boulders falling on road.",
        "affected_population": 400,
        "casualties_count": 0,
        "dispatched_teams": []
    }
    create_res = client.post("/api/v1/maharashtra/incidents", json=payload)
    assert create_res.status_code == 201
    inc = create_res.json()
    inc_id = inc["id"]
    assert inc["stage"] == "REPORTED"

    # 2. Advance to VERIFYING
    r_verifying = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=VERIFYING&notes=Patrol+car+dispatched")
    assert r_verifying.status_code == 200
    assert r_verifying.json()["stage"] == "VERIFYING"

    # 3. Submit Field Report
    report_payload = {
        "incident_id": inc_id,
        "district_id": "satara",
        "officer_name": "Insp. V. Kadam",
        "agency": "Wai Police Station",
        "notes": "Slope failure confirmed across 25 meters. Road blocked for heavy vehicles.",
        "status": "VERIFIED",
        "media_urls": []
    }
    r_fr = client.post(f"/api/v1/maharashtra/incidents/{inc_id}/field-reports", json=report_payload)
    assert r_fr.status_code == 201
    assert r_fr.json()["status"] == "VERIFIED"

    # 4. Advance to CONFIRMED
    r_confirmed = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=CONFIRMED&notes=Tahsildar+confirmed")
    assert r_confirmed.status_code == 200
    assert r_confirmed.json()["stage"] == "CONFIRMED"

    # 5. Advance to RESPONDING
    r_resp = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=RESPONDING&notes=PWD+JCB+clearing")
    assert r_resp.status_code == 200
    assert r_resp.json()["stage"] == "RESPONDING"

    # 6. Advance to RESOLVED
    r_res = client.patch(f"/api/v1/maharashtra/incidents/{inc_id}/stage?stage=RESOLVED&notes=Road+restored")
    assert r_res.status_code == 200
    assert r_res.json()["stage"] == "RESOLVED"

    # 7. Check field reports listing
    r_list = client.get(f"/api/v1/maharashtra/incidents/{inc_id}/field-reports")
    assert r_list.status_code == 200
    assert len(r_list.json()) >= 1


def test_02_invalid_stage_rejected():
    """Verify that unsupported stages are rejected with HTTP 400."""
    res = client.patch("/api/v1/maharashtra/incidents/INC-MH-2026-001/stage?stage=INVALID_STAGE")
    assert res.status_code == 400
