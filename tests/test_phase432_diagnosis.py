"""
SIH26001 - Phase 4.3.2: ML Model & Dataset Diagnosis Verification Suite
Tests to verify:
1. spatial_folds.npy exists and has 5 folds
2. 33-feature schema remains unchanged
3. Forbidden leakage columns are absent
4. Diagnosis report exists and covers required sections
5. Existing RF and XGBoost artifacts are unmodified with preserved metrics
"""

import json
import os
import unittest
from pathlib import Path
import numpy as np

REPO_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = REPO_ROOT / "ml" / "models"
OUTPUTS_DIR = REPO_ROOT / "ml" / "outputs"
DOCS_DIR = REPO_ROOT / "docs"

EXPECTED_33_FEATURES = [
    "Slope_mean",
    "Rlf_mean",
    "RnSum_mean",
    "NDVI_mean",
    "area",
    "pga_mean",
    "VCv_mean",
    "HCv_mean",
    "litho_0",
    "litho_1",
    "litho_2",
    "litho_3",
    "litho_4",
    "litho_5",
    "litho_6",
    "litho_7",
    "litho_8",
    "lcover_11",
    "lcover_14",
    "lcover_20",
    "lcover_30",
    "lcover_40",
    "lcover_50",
    "lcover_60",
    "lcover_70",
    "lcover_100",
    "lcover_110",
    "lcover_120",
    "lcover_130",
    "lcover_140",
    "lcover_190",
    "lcover_200",
    "lcover_210",
]

FORBIDDEN_COLUMNS = {"fid", "ID", "SI", "lsd", "geom", "geometry"}


class TestPhase432Diagnosis(unittest.TestCase):
    """Test suite for Phase 4.3.2 diagnosis requirements and invariants."""

    def test_01_spatial_folds_exists_and_valid(self):
        """Verify spatial_folds.npy exists, matches dataset size, and has 5 folds."""
        folds_path = MODELS_DIR / "spatial_folds.npy"
        self.assertTrue(folds_path.exists(), f"Missing {folds_path}")
        
        folds = np.load(folds_path)
        self.assertEqual(len(folds), 124553, "spatial_folds size mismatch with 124,553 rows")
        
        unique_folds = np.unique(folds)
        self.assertEqual(len(unique_folds), 5, f"Expected exactly 5 folds, got {len(unique_folds)}")
        self.assertTrue(set(unique_folds).issubset({0, 1, 2, 3, 4}))

    def test_02_feature_schema_unchanged(self):
        """Verify 33-feature schema matches approved feature specification."""
        schema_path = MODELS_DIR / "feature_schema.json"
        self.assertTrue(schema_path.exists(), f"Missing {schema_path}")
        
        with open(schema_path, "r") as f:
            schema = json.load(f)
            
        features = [feat["name"] for feat in schema["features"]]
        self.assertEqual(len(features), 33, f"Expected 33 features, got {len(features)}")
        self.assertEqual(features, EXPECTED_33_FEATURES, "Feature schema order or content altered")

    def test_03_forbidden_columns_absent(self):
        """Verify that forbidden leakage columns are absent from schema."""
        schema_path = MODELS_DIR / "feature_schema.json"
        with open(schema_path, "r") as f:
            schema = json.load(f)
            
        features = set(feat["name"] for feat in schema["features"])
        leakage = features.intersection(FORBIDDEN_COLUMNS)
        self.assertEqual(len(leakage), 0, f"Detected forbidden leakage columns in schema: {leakage}")

    def test_04_diagnosis_report_exists(self):
        """Verify PHASE_4_3_2_ML_DIAGNOSIS_REPORT.md exists and covers all key sections."""
        report_path = DOCS_DIR / "PHASE_4_3_2_ML_DIAGNOSIS_REPORT.md"
        self.assertTrue(report_path.exists(), f"Missing {report_path}")
        
        content = report_path.read_text(encoding="utf-8")
        self.assertGreater(len(content), 1000, "Report content too short")
        
        # Verify core diagnostic topics are addressed
        self.assertIn("0.7884", content)
        self.assertIn("0.7600", content)
        self.assertIn("0.7424", content)
        self.assertIn("Spatial Fold Audit", content)
        self.assertIn("Feature Distribution Shift", content)
        self.assertIn("Logistic Regression Inspection", content)
        self.assertIn("Leakage", content)
        self.assertIn("Brier Score", content)
        self.assertIn("Final Comprehensive Diagnosis", content)

    def test_05_existing_artifacts_preserved(self):
        """Verify RF and XGBoost model artifacts and metrics files are preserved."""
        rf_model_path = MODELS_DIR / "landslide_random_forest.pkl"
        xgb_model_path = MODELS_DIR / "xgboost_landslide_model.pkl"
        rf_metrics_path = OUTPUTS_DIR / "random_forest_metrics.json"
        xgb_metrics_path = OUTPUTS_DIR / "xgboost_metrics.json"

        self.assertTrue(rf_model_path.exists(), "Missing RF model pickle")
        self.assertTrue(xgb_model_path.exists(), "Missing XGBoost model pickle")
        self.assertTrue(rf_metrics_path.exists(), "Missing RF metrics JSON")
        self.assertTrue(xgb_metrics_path.exists(), "Missing XGBoost metrics JSON")

        self.assertGreater(os.path.getsize(rf_model_path), 10_000_000, "RF model corrupted or empty")
        self.assertGreater(os.path.getsize(xgb_model_path), 500_000, "XGBoost model corrupted or empty")

        # Verify preserved metrics values
        with open(rf_metrics_path, "r") as f:
            rf_m = json.load(f)
        with open(xgb_metrics_path, "r") as f:
            xgb_m = json.load(f)

        self.assertAlmostEqual(rf_m["out_of_fold_metrics"]["roc_auc"], 0.7600, places=3)
        self.assertAlmostEqual(xgb_m["out_of_fold_metrics"]["roc_auc"], 0.7424, places=3)
        self.assertEqual(rf_m["out_of_fold_metrics"]["baseline_lr_cv_roc_auc"], 0.7884)
        self.assertEqual(xgb_m["out_of_fold_metrics"]["comparisons"]["logistic_regression_roc_auc"], 0.7884)


if __name__ == "__main__":
    unittest.main()
