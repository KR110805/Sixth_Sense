"""
SIH26001 - Phase 5.1: Risk Command Center Frontend Integration Tests

Validates the backend endpoints and integration contracts supporting the frontend command center:
1. test_01_fusion_endpoint_200: POST /api/v1/risk/fusion returns 200 OK
2. test_02_fusion_all_sources: 3-source fusion response has all required fields for frontend
3. test_03_fusion_missing_rsf: Missing RSF returns DEGRADED quality and redistributed weights
4. test_04_fusion_missing_environmental: Missing environmental returns DEGRADED quality
5. test_05_fusion_critical_state: High hazard inputs trigger CRITICAL risk level
6. test_06_fusion_conflict_detection: Divergent signals (high susceptibility vs low RSF/env) flag MAJOR conflict
7. test_07_fusion_low_state: Nominal/low hazard signals yield LOW risk level
8. test_08_fusion_validation_error: Missing location triggers 422 Unprocessable Entity
9. test_09_existing_endpoints_intact: Core risk, environmental, and system health endpoints remain functional
"""

import sys
import os
import unittest
from fastapi.testclient import TestClient

# Setup python path
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)
sys.path.insert(0, ROOT_DIR)

from main import app


class TestPhase51FrontendIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_fusion_endpoint_200(self):
        """POST /api/v1/risk/fusion returns 200 with minimal valid input."""
        payload = {
            "location": "shillong",
            "susceptibility": {
                "susceptibility_score": 0.65,
                "model_version": "LR_SPATIAL_V1",
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["location"], "shillong")
        self.assertIn("risk_score", data)
        self.assertIn("risk_level", data)
        self.assertIn("data_quality", data)

    def test_02_fusion_all_sources(self):
        """Full 3-source fusion response contains all fields needed by frontend components."""
        payload = {
            "location": "shillong",
            "susceptibility": {
                "susceptibility_score": 0.72,
                "model_version": "LR_SPATIAL_V1",
            },
            "rsf_early_warning": {
                "warning_score": 68.5,
                "model_probability": 0.68,
                "risk_level": "HIGH",
                "provenance": "RSF_RECONSTRUCTED_FAILURE_SERIES",
            },
            "environmental": {
                "rainfall_1h_mm": 24.5,
                "rainfall_24h_mm": 180.0,
                "soil_moisture_pct": 78.5,
                "pore_pressure_kpa": 42.0,
                "ground_movement_mm": 3.8,
                "tilt_deg": 1.6,
                "vibration_g": 0.045,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        # Score & level
        self.assertIsInstance(data["risk_score"], (int, float))
        self.assertIn(data["risk_level"], ["LOW", "MODERATE", "HIGH", "CRITICAL"])

        # Evidence contributions (must have 3 sources)
        self.assertEqual(len(data["evidence_contributions"]), 3)
        sources = {e["source"]: e for e in data["evidence_contributions"]}
        self.assertTrue(sources["susceptibility"]["available"])
        self.assertTrue(sources["rsf_early_warning"]["available"])
        self.assertTrue(sources["environmental"]["available"])

        # Active weights sum to 1.0
        total_weight = sum(e["active_weight"] for e in data["evidence_contributions"])
        self.assertAlmostEqual(total_weight, 1.0, places=2)

        # Quality tier
        self.assertEqual(data["data_quality"]["quality_tier"], "FULL")
        self.assertEqual(data["data_quality"]["sources_present"], 3)
        self.assertEqual(data["data_quality"]["sources_total"], 3)
        self.assertEqual(data["data_quality"]["evidence_completeness"], 1.0)
        self.assertEqual(len(data["data_quality"]["missing_sources"]), 0)

        # Explanation & recommendations
        self.assertTrue(len(data["explanation"]) > 0)
        self.assertTrue(len(data["operational_recommendation"]) > 0)
        self.assertTrue(len(data["governance_note"]) > 0)

    def test_03_fusion_missing_rsf(self):
        """When RSF is missing, quality is DEGRADED and weights redistribute between susc and env."""
        payload = {
            "location": "guwahati",
            "susceptibility": {
                "susceptibility_score": 0.40,
            },
            "environmental": {
                "rainfall_1h_mm": 5.0,
                "rainfall_24h_mm": 25.0,
                "ground_movement_mm": 0.1,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["data_quality"]["quality_tier"], "DEGRADED")
        self.assertIn("rsf_early_warning", data["data_quality"]["missing_sources"])
        self.assertEqual(data["data_quality"]["sources_present"], 2)

        # Verify weights redistributed
        sources = {e["source"]: e for e in data["evidence_contributions"]}
        self.assertFalse(sources["rsf_early_warning"]["available"])
        self.assertEqual(sources["rsf_early_warning"]["active_weight"], 0.0)
        self.assertGreater(sources["susceptibility"]["active_weight"], sources["susceptibility"]["weight"])

    def test_04_fusion_missing_soil(self):
        """When environmental inputs are missing, quality is DEGRADED."""
        payload = {
            "location": "tawang",
            "susceptibility": {
                "susceptibility_score": 0.80,
            },
            "rsf_early_warning": {
                "warning_score": 75.0,
                "model_probability": 0.75,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["data_quality"]["quality_tier"], "DEGRADED")
        self.assertIn("environmental", data["data_quality"]["missing_sources"])

    def test_05_fusion_critical_state(self):
        """High hazard inputs produce CRITICAL risk level."""
        payload = {
            "location": "shillong",
            "susceptibility": {"susceptibility_score": 0.95},
            "rsf_early_warning": {
                "warning_score": 92.0,
                "model_probability": 0.94,
                "risk_level": "CRITICAL",
            },
            "environmental": {
                "rainfall_1h_mm": 60.0,
                "rainfall_24h_mm": 350.0,
                "soil_moisture_pct": 95.0,
                "pore_pressure_kpa": 85.0,
                "ground_movement_mm": 18.5,
                "tilt_deg": 6.2,
                "vibration_g": 0.12,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertGreaterEqual(data["risk_score"], 75.0)
        self.assertEqual(data["risk_level"], "CRITICAL")
        self.assertIn("EVACUATE", data["operational_recommendation"].upper())

    def test_06_fusion_conflict_detection(self):
        """Divergent sources (very high susceptibility vs near-zero RSF and env) produce conflict flags."""
        payload = {
            "location": "guwahati",
            "susceptibility": {"susceptibility_score": 0.95},  # 95 pts
            "rsf_early_warning": {
                "warning_score": 5.0,  # 5 pts (delta = 90 pts > 35 threshold)
                "model_probability": 0.05,
            },
            "environmental": {
                "rainfall_1h_mm": 0.0,
                "rainfall_24h_mm": 0.0,
                "ground_movement_mm": 0.0,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertGreaterEqual(len(data["conflicts"]), 1)
        conflict = data["conflicts"][0]
        self.assertIn(conflict["severity"], ["MODERATE", "MAJOR"])
        self.assertIn("susceptibility", conflict["pair"])

    def test_07_fusion_low_state(self):
        """Minimal hazard signals yield LOW risk level."""
        payload = {
            "location": "guwahati",
            "susceptibility": {"susceptibility_score": 0.15},
            "rsf_early_warning": {
                "warning_score": 10.0,
                "model_probability": 0.10,
                "risk_level": "LOW",
            },
            "environmental": {
                "rainfall_1h_mm": 1.0,
                "rainfall_24h_mm": 5.0,
                "soil_moisture_pct": 20.0,
                "ground_movement_mm": 0.0,
                "tilt_deg": 0.1,
                "vibration_g": 0.005,
            },
        }
        res = self.client.post("/api/v1/risk/fusion", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertLess(data["risk_score"], 25.0)
        self.assertEqual(data["risk_level"], "LOW")

    def test_08_fusion_validation_error(self):
        """Missing required field 'location' returns 422 Unprocessable Entity."""
        res = self.client.post("/api/v1/risk/fusion", json={})
        self.assertEqual(res.status_code, 422)

    def test_09_existing_endpoints_intact(self):
        """Verify existing risk, environmental, and health endpoints continue to function."""
        # Risk latest
        r_risk = self.client.get("/api/v1/risk/latest")
        self.assertEqual(r_risk.status_code, 200)
        self.assertIn("locations", r_risk.json())

        # Risk what-if
        r_whatif = self.client.post(
            "/api/v1/risk/what-if",
            json={
                "location": "shillong",
                "rainfall_multiplier": 1.5,
                "ground_movement_multiplier": 2.0,
            },
        )
        self.assertEqual(r_whatif.status_code, 200)
        self.assertTrue(r_whatif.json()["is_scenario"])

        # Health endpoint
        r_health = self.client.get("/health")
        self.assertEqual(r_health.status_code, 200)
        self.assertEqual(r_health.json()["status"], "ok")


if __name__ == "__main__":
    unittest.main()
