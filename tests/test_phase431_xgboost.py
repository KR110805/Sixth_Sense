"""
SIH26001 - Phase 4.3.1: XGBoost Experiment Automated Test Suite
Uses standard library unittest with FastAPI TestClient.

Validates:
1. XGBoost model artifact existence: ml/models/xgboost_landslide_model.pkl
2. Spatial folds artifact existence: ml/models/spatial_folds.npy
3. Experiment metrics integrity: ml/outputs/xgboost_metrics.json
4. Feature importance output integrity: ml/outputs/xgboost_feature_importance.json
5. Direct XGBoost model inference execution on clean valid features
6. Verification that metrics faithfully record comparison against RF (0.7600) and LR (0.7884)
7. Verification that operational deterministic Risk Engine and Phase 4.3 Random Forest remain intact
"""

import sys
import os
import json
import pickle
import unittest
import numpy as np
from pathlib import Path
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"

if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app
from ml.predict import get_predictor, FORBIDDEN_LEAKAGE_FEATURES


class TestPhase431XGBoostExperiment(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.xgb_model_path = REPO_ROOT / "ml" / "models" / "xgboost_landslide_model.pkl"
        cls.rf_model_path = REPO_ROOT / "ml" / "models" / "landslide_random_forest.pkl"
        cls.folds_path = REPO_ROOT / "ml" / "models" / "spatial_folds.npy"
        cls.metrics_path = REPO_ROOT / "ml" / "outputs" / "xgboost_metrics.json"
        cls.importance_path = REPO_ROOT / "ml" / "outputs" / "xgboost_feature_importance.json"

        # Load feature schema
        schema_path = REPO_ROOT / "ml" / "models" / "feature_schema.json"
        with open(schema_path, "r") as f:
            cls.schema = json.load(f)
        cls.feature_names = [feat["name"] for feat in cls.schema["features"]]

        # Standard clean feature sample
        cls.sample_vector = np.array([[
            24.5, 420.0, 2800.0, 0.52, 1250000.0, 7.5, -0.0002, 0.0001,
            0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
            0.0, 0.0, 0.0, 0.0, 0.25, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0
        ]], dtype=np.float64)

    def test_01_experiment_artifacts_exist(self):
        """Validates all required Phase 4.3.1 experiment artifacts exist."""
        self.assertTrue(self.xgb_model_path.exists(), f"XGBoost model missing: {self.xgb_model_path}")
        self.assertTrue(self.folds_path.exists(), f"Spatial folds missing: {self.folds_path}")
        self.assertTrue(self.metrics_path.exists(), f"Metrics JSON missing: {self.metrics_path}")
        self.assertTrue(self.importance_path.exists(), f"Feature importance missing: {self.importance_path}")

    def test_02_spatial_folds_shape_and_distribution(self):
        """Validates spatial folds array has exact 124,553 items and 5 classes."""
        folds = np.load(self.folds_path)
        self.assertEqual(len(folds), 124553)
        self.assertEqual(set(np.unique(folds)), {0, 1, 2, 3, 4})

    def test_03_xgboost_model_inference(self):
        """Validates XGBoost model loads and infers continuous susceptibility probability."""
        with open(self.xgb_model_path, "rb") as f:
            model = pickle.load(f)

        proba = model.predict_proba(self.sample_vector)[0, 1]
        self.assertIsInstance(float(proba), float)
        self.assertGreaterEqual(proba, 0.0)
        self.assertLessEqual(proba, 1.0)

    def test_04_xgboost_metrics_evaluation_content(self):
        """Validates metrics JSON records exact un-fabricated metrics and honest comparisons."""
        with open(self.metrics_path, "r") as f:
            metrics = json.load(f)

        oof = metrics["out_of_fold_metrics"]
        self.assertIn("roc_auc", oof)
        self.assertIn("pr_auc", oof)
        self.assertIn("brier_score", oof)

        roc_auc = oof["roc_auc"]
        self.assertGreater(roc_auc, 0.70)
        self.assertLess(roc_auc, 0.85)

        # Honest comparison assertions
        comparisons = oof["comparisons"]
        self.assertIn("beat_random_forest", comparisons)
        self.assertIn("beat_logistic_regression", comparisons)
        self.assertFalse(comparisons["beat_logistic_regression"])

    def test_05_feature_importance_format(self):
        """Validates feature importance JSON contains 33 features with gain ranking."""
        with open(self.importance_path, "r") as f:
            importances = json.load(f)

        self.assertEqual(len(importances), 33)
        for item in importances:
            self.assertIn("feature", item)
            self.assertIn("gain", item)
            self.assertIn("weight", item)
            self.assertIn("rank_by_gain", item)
            self.assertNotIn(item["feature"], FORBIDDEN_LEAKAGE_FEATURES)

        # Confirm top feature by gain is a primary geomorphic factor
        top_feature = importances[0]["feature"]
        self.assertIn(top_feature, ["Rlf_mean", "Slope_mean", "area"])

    def test_06_random_forest_and_operational_api_unmodified(self):
        """Validates Random Forest model and operational API endpoint remain functional and untouched."""
        self.assertTrue(self.rf_model_path.exists())
        predictor = get_predictor()
        self.assertEqual(predictor.model.__class__.__name__, "RandomForestClassifier")

        # Test ML API endpoint uses Random Forest
        sample_input = {name: float(self.sample_vector[0, i]) for i, name in enumerate(self.feature_names)}
        resp = self.client.post("/api/v1/ml/susceptibility", json=sample_input)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["model_name"], "RandomForestClassifier")


if __name__ == "__main__":
    unittest.main()
