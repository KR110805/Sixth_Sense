"""
SIH26001 - Phase 4.3: Landslide Susceptibility ML Model Automated Test Suite
Uses standard library unittest with FastAPI TestClient.

Validates:
1. Model artifact existence: ml/models/landslide_random_forest.pkl
2. Feature schema integrity: ml/models/feature_schema.json (exactly 33 features)
3. Valid inference execution with LandslideSusceptibilityPredictor
4. Rejection of missing features
5. Rejection of incorrect / unexpected feature names
6. Strict rejection of data leakage features (fid, ID, SI, lsd, geom)
7. Output score validity (float between 0.0 and 1.0)
8. Designation of score as 'ML susceptibility score' (not uncalibrated probability)
9. FastAPI endpoint integration: POST /api/v1/ml/susceptibility -> 200 OK
10. FastAPI endpoint validation errors: 422 on invalid / missing / leakage inputs
11. Governance preservation: Deterministic Risk Engine remains untouched as operational truth
"""

import sys
import os
import json
import unittest
from pathlib import Path
from fastapi.testclient import TestClient

# Path configuration
REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"

if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app
from ml.predict import LandslideSusceptibilityPredictor, FORBIDDEN_LEAKAGE_FEATURES


class TestPhase43MLModel(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.model_path = REPO_ROOT / "ml" / "models" / "landslide_random_forest.pkl"
        cls.schema_path = REPO_ROOT / "ml" / "models" / "feature_schema.json"
        cls.metrics_path = REPO_ROOT / "ml" / "outputs" / "random_forest_metrics.json"
        cls.importance_path = REPO_ROOT / "ml" / "outputs" / "random_forest_feature_importance.json"

        # Construct a representative valid slope unit feature input
        cls.valid_features = {
            # Continuous (8)
            "Slope_mean": 24.5,
            "Rlf_mean": 420.0,
            "RnSum_mean": 2800.0,
            "NDVI_mean": 0.52,
            "area": 1250000.0,
            "pga_mean": 7.5,
            "VCv_mean": -0.0002,
            "HCv_mean": 0.0001,
            # Lithology (9)
            "litho_0": 0.0,
            "litho_1": 0.0,
            "litho_2": 0.0,
            "litho_3": 0.0,
            "litho_4": 0.0,
            "litho_5": 0.0,
            "litho_6": 0.0,
            "litho_7": 0.0,
            "litho_8": 0.0,
            # Land Cover (16)
            "lcover_11": 0.0,
            "lcover_14": 0.0,
            "lcover_20": 0.0,
            "lcover_30": 0.0,
            "lcover_40": 0.25,
            "lcover_50": 0.0,
            "lcover_60": 0.0,
            "lcover_70": 0.0,
            "lcover_100": 0.0,
            "lcover_110": 0.0,
            "lcover_120": 0.0,
            "lcover_130": 0.0,
            "lcover_140": 0.0,
            "lcover_190": 0.0,
            "lcover_200": 0.0,
            "lcover_210": 0.0,
        }

    def test_01_model_files_exist(self):
        """Validates that all serialized model artifacts and schemas exist."""
        self.assertTrue(self.model_path.exists(), f"Model file missing: {self.model_path}")
        self.assertTrue(self.schema_path.exists(), f"Schema file missing: {self.schema_path}")
        self.assertTrue(self.metrics_path.exists(), f"Metrics file missing: {self.metrics_path}")
        self.assertTrue(self.importance_path.exists(), f"Feature importance missing: {self.importance_path}")

    def test_02_feature_schema_integrity(self):
        """Validates feature schema contains exactly 33 features with no leakage columns."""
        with open(self.schema_path, "r") as f:
            schema = json.load(f)

        self.assertEqual(schema["feature_count"], 33)
        self.assertEqual(len(schema["features"]), 33)
        feature_names = [feat["name"] for feat in schema["features"]]

        # Verify no forbidden leakage columns
        for forbidden in FORBIDDEN_LEAKAGE_FEATURES:
            self.assertNotIn(forbidden, feature_names, f"Leakage column '{forbidden}' in schema!")

        # Verify key continuous features
        self.assertIn("Slope_mean", feature_names)
        self.assertIn("Rlf_mean", feature_names)
        self.assertIn("RnSum_mean", feature_names)
        self.assertIn("NDVI_mean", feature_names)
        self.assertIn("area", feature_names)

    def test_03_prediction_valid_input(self):
        """Validates predictor produces valid susceptibility score for clean input."""
        predictor = LandslideSusceptibilityPredictor(self.model_path, self.schema_path)
        result = predictor.predict(self.valid_features)

        self.assertIsInstance(result, dict)
        self.assertIn("susceptibility_score", result)
        score = result["susceptibility_score"]
        self.assertIsInstance(score, float)
        self.assertGreaterEqual(score, 0.0)
        self.assertLessEqual(score, 1.0)
        self.assertEqual(result["model_name"], "RandomForestClassifier")
        self.assertEqual(result["score_type"], "ML susceptibility score")

    def test_04_prediction_rejects_missing_features(self):
        """Validates predictor rejects inputs with missing features."""
        predictor = LandslideSusceptibilityPredictor(self.model_path, self.schema_path)
        incomplete_features = self.valid_features.copy()
        del incomplete_features["Slope_mean"]

        with self.assertRaises(ValueError) as ctx:
            predictor.predict(incomplete_features)
        self.assertIn("Missing required features", str(ctx.exception))

    def test_05_prediction_rejects_incorrect_features(self):
        """Validates predictor rejects unrecognized or misspelled feature names."""
        predictor = LandslideSusceptibilityPredictor(self.model_path, self.schema_path)
        invalid_features = self.valid_features.copy()
        invalid_features["unknown_feature_xyz"] = 123.4

        with self.assertRaises(ValueError) as ctx:
            predictor.predict(invalid_features)
        self.assertIn("Unexpected unknown features", str(ctx.exception))

    def test_06_prediction_rejects_forbidden_leakage_features(self):
        """Validates predictor strictly blocks fid, ID, SI, lsd, and geom."""
        predictor = LandslideSusceptibilityPredictor(self.model_path, self.schema_path)
        for forbidden in ["fid", "ID", "SI", "lsd", "geom"]:
            leakage_input = self.valid_features.copy()
            leakage_input[forbidden] = 0.5
            with self.assertRaises(ValueError) as ctx:
                predictor.predict(leakage_input)
            self.assertIn("Data leakage violation", str(ctx.exception))

    def test_07_api_endpoint_success(self):
        """Validates POST /api/v1/ml/susceptibility returns 200 OK and valid schema."""
        response = self.client.post("/api/v1/ml/susceptibility", json=self.valid_features)
        self.assertEqual(response.status_code, 200, f"API Error: {response.text}")

        data = response.json()
        self.assertEqual(data["model_name"], "RandomForestClassifier")
        self.assertIn("susceptibility_score", data)
        self.assertGreaterEqual(data["susceptibility_score"], 0.0)
        self.assertLessEqual(data["susceptibility_score"], 1.0)
        self.assertEqual(data["score_type"], "ML susceptibility score")
        self.assertIn("governance_note", data)

    def test_08_api_endpoint_rejects_leakage_features(self):
        """Validates POST /api/v1/ml/susceptibility rejects requests containing leakage columns."""
        for forbidden in ["fid", "ID", "SI", "lsd", "geom"]:
            leakage_payload = self.valid_features.copy()
            leakage_payload[forbidden] = 1.0
            response = self.client.post("/api/v1/ml/susceptibility", json=leakage_payload)
            self.assertEqual(response.status_code, 422, f"Failed to reject leakage feature {forbidden}")

    def test_09_api_endpoint_rejects_missing_features(self):
        """Validates POST /api/v1/ml/susceptibility returns 422 when required fields are missing."""
        incomplete_payload = self.valid_features.copy()
        del incomplete_payload["Rlf_mean"]
        response = self.client.post("/api/v1/ml/susceptibility", json=incomplete_payload)
        self.assertEqual(response.status_code, 422)

    def test_10_deterministic_risk_engine_intact(self):
        """Validates that existing deterministic risk engine remains operational and untouched."""
        from services.risk.risk_model import RiskModelEngine
        self.assertEqual(RiskModelEngine.classify_severity(10), "LOW")
        self.assertEqual(RiskModelEngine.classify_severity(45), "MODERATE")
        self.assertEqual(RiskModelEngine.classify_severity(65), "HIGH")
        self.assertEqual(RiskModelEngine.classify_severity(85), "CRITICAL")

        # Also verify agents endpoint includes deterministic risk engine
        response = self.client.get("/api/v1/agents/shillong")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("risk_engine", data)
        self.assertIn("risk_score", data["risk_engine"])


if __name__ == "__main__":
    unittest.main()
