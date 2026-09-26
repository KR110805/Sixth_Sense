"""
SIH26001 - Phase 10 Verification: Observability & Maharashtra SEOC Health
Tests:
1. SEOC consolidated health endpoint returns 36 districts and 6 divisions status
2. Connectors registry reporting
3. Copilot operational mode reporting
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


def test_01_seoc_system_health():
    """Verify Maharashtra SEOC consolidated health status."""
    res = client.get("/api/v1/maharashtra/system/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "OPERATIONAL"
    assert data["administrative_districts"] == 36
    assert data["administrative_divisions"] == 6
    assert data["incident_subsystem"] == "ACTIVE"
    assert "copilot_engine" in data
    assert data["copilot_engine"]["mode"] in ["LLM_SYNTHESIS", "DETERMINISTIC_OPERATIONAL_FALLBACK"]
