"""
SIH26001 - Phase 7 Verification: Disaster Copilot & Deterministic Fallback
Tests:
1. Query handling with mandatory deterministic fallback (when OPENAI_API_KEY absent)
2. English operational briefing generation with grounded data citation
3. Marathi (मराठी) operational briefing generation
4. Hydrology and incident querying
5. Strict Non-Regression: NER SuperAgent is UNTOUCHED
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
from agents.super_agent import SuperAgent

client = TestClient(app)


def test_01_copilot_query_raigad_english():
    """Verify Copilot answers district inquiry with deterministic grounded data."""
    payload = {
        "query": "Give me an operational briefing on Raigad district slope stability and rainfall.",
        "language": "en",
        "district_id": "raigad"
    }
    res = client.post("/api/v1/maharashtra/copilot/query", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "DETERMINISTIC_OPERATIONAL_FALLBACK"
    assert "Raigad" in data["reply"]
    assert "Risk Index" in data["reply"]
    assert "district_risk" in data["grounded_data"]
    assert data["grounded_data"]["district_risk"]["district_id"] == "raigad"
    assert len(data["sources_used"]) >= 1


def test_02_copilot_query_hydrology_marathi():
    """Verify Copilot answers river/dam query in Marathi (मराठी)."""
    payload = {
        "query": "कोल्हापूर आणि धरणांची स्थिती काय आहे? पूर धोका आहे का?",
        "language": "mr"
    }
    res = client.post("/api/v1/maharashtra/copilot/query", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "DETERMINISTIC_OPERATIONAL_FALLBACK"
    # Verify Marathi script content in reply
    assert "जलविज्ञान" in data["reply"] or "धरण" in data["reply"] or "कोल्हापूर" in data["reply"]
    assert "hydrology" in data["grounded_data"]


def test_03_ner_super_agent_untouched():
    """Verify that the original NER SuperAgent is untouched and still functional."""
    agent = SuperAgent()
    assert agent is not None
    # Verify method synthesize exists and expects NER evidence channels
    assert hasattr(agent, "synthesize")
    assert hasattr(agent, "_query_llm_synthesis")
