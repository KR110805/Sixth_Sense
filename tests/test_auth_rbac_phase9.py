"""
SIH26001 - Phase 9 Verification: Role-Based Access Control & Audit Trail
Tests:
1. JWT access token generation and cryptographic verification
2. Role extraction: STATE_CONTROLLER, DISTRICT_COLLECTOR, FIELD_RESPONDER
3. Audit trail recording and retrieval
4. Backward compatibility: Zero disruption to existing NER unauthenticated routes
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
from services.auth.jwt_handler import create_access_token, verify_token
from services.auth.audit import log_audit_event, get_audit_logs

client = TestClient(app)


def test_01_jwt_token_generation_and_verification():
    """Verify standard JWT generation and decoding."""
    token = create_access_token(user_id="OFFICER-SATARA-01", role="DISTRICT_COLLECTOR", district_id="satara")
    assert token is not None
    assert isinstance(token, str)

    payload = verify_token(token)
    assert payload is not None
    assert payload["sub"] == "OFFICER-SATARA-01"
    assert payload["role"] == "DISTRICT_COLLECTOR"
    assert payload["district_id"] == "satara"
    assert payload["iss"] == "sih26001-maharashtra-seoc"


def test_02_auth_token_api_endpoint():
    """Verify token generation endpoint."""
    res = client.post("/api/v1/maharashtra/auth/token", json={
        "user_id": "CONTROLLER-HQ-01",
        "role": "STATE_CONTROLLER"
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "STATE_CONTROLLER"


def test_03_audit_trail_logging_and_retrieval():
    """Verify immutable audit log entry is written and readable."""
    entry = log_audit_event(
        actor_id="CONTROLLER-HQ-01",
        actor_role="STATE_CONTROLLER",
        action="EVACUATION_ORDER_CONFIRMED",
        resource_type="DISTRICT",
        resource_id="raigad",
        details={"villages": ["Mahad", "Poladpur"], "evacuees": 450}
    )
    assert entry["action"] == "EVACUATION_ORDER_CONFIRMED"
    assert entry["resource_id"] == "raigad"

    res = client.get("/api/v1/maharashtra/audit/logs?limit=10")
    assert res.status_code == 200
    logs = res.json()
    assert len(logs) >= 1
    actions = {l["action"] for l in logs}
    assert "EVACUATION_ORDER_CONFIRMED" in actions


def test_04_ner_backward_compatibility():
    """Verify that existing NER routes remain open and unblocked."""
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
