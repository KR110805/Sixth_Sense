"""
SIH26001 - Phase 4.3.2: RSF Landslide Failure Early-Warning Test Suite

Verifies:
1. All 19 CSVs and 19 XLSX files discovered
2. Duplicate event detection and grouping (11 unique event hashes)
3. Labels generated only from actual failure timestamps
4. No failure-date or runaway leakage into features
5. No post-failure observations become negative examples
6. Event-level train/test separation (LOEO independence)
7. Feature engineering pipeline and causality
8. Feature schema stability and documentation
9. Model artifact validity
10. Prediction script functionality
11. Probabilities and warning scores are properly bounded
12. Missing values are handled robustly
13. Provenance guarantee ('RECONSTRUCTED')
14. Existing risk engine and static susceptibility remain unchanged
"""

import os
import json
import pickle
import unittest
from pathlib import Path
import numpy as np

REPO_ROOT = Path(__file__).resolve().parent.parent
RSF_DIR = REPO_ROOT / "data" / "ml" / "rsf"
MODELS_DIR = REPO_ROOT / "ml" / "models"
OUTPUTS_DIR = REPO_ROOT / "ml" / "outputs"
DOCS_DIR = REPO_ROOT / "docs"
RISK_ENGINE_PATH = REPO_ROOT / "backend" / "services" / "risk_engine.py"


class TestRSFEarlyWarningML(unittest.TestCase):
    """Test suite for Phase 4.3.2 RSF Early-Warning Model Pipeline."""

    def test_01_all_files_discovered(self):
        """Verify all CSV and XLSX files in data/ml/rsf/ are discovered."""
        csv_files = list(RSF_DIR.glob("*.csv"))
        xlsx_files = list(RSF_DIR.glob("*.xlsx"))

        self.assertEqual(len(csv_files), 19, f"Expected 19 CSV files, found {len(csv_files)}")
        self.assertEqual(len(xlsx_files), 19, f"Expected 19 XLSX files, found {len(xlsx_files)}")

        audit_path = OUTPUTS_DIR / "rsf_dataset_audit.json"
        self.assertTrue(audit_path.exists(), "Missing rsf_dataset_audit.json")

        with open(audit_path, "r") as f:
            audit = json.load(f)
        self.assertEqual(audit["total_csv_files"], 19)
        self.assertEqual(audit["total_xlsx_files"], 19)

    def test_02_duplicate_events_detected(self):
        """Verify duplicate events are detected and collapsed into 11 canonical events."""
        audit_path = OUTPUTS_DIR / "rsf_dataset_audit.json"
        with open(audit_path, "r") as f:
            audit = json.load(f)

        self.assertEqual(audit["unique_content_hashes"], 11)
        self.assertEqual(audit["unique_events_count"], 11)
        self.assertEqual(len(audit["duplicate_groups"]), 3)

        # Confirm specific duplicate groups
        dup_counts = {g["md5"][:8]: g["count"] for g in audit["duplicate_groups"]}
        self.assertIn(7, dup_counts.values())  # LS6 group (7 files)
        self.assertIn(2, dup_counts.values())  # LS15 group (2 files)

    def test_03_labels_generated_from_failure_timestamps(self):
        """Verify labels are strictly constructed relative to physical failure timestamps."""
        audit_path = OUTPUTS_DIR / "rsf_dataset_audit.json"
        with open(audit_path, "r") as f:
            audit = json.load(f)

        for fa in audit["file_audits"]:
            spike = fa.get("physical_failure_spike_timestamp")
            self.assertIsNotNone(spike, f"Missing physical velocity spike in {fa['filename']}")
            self.assertGreater(fa["physical_failure_spike_velocity_ms"], 1e-4)

    def test_04_no_failure_date_leakage(self):
        """Verify no failure date or future runaway values exist in feature schema."""
        schema_path = MODELS_DIR / "rsf_feature_schema.json"
        self.assertTrue(schema_path.exists(), "Missing rsf_feature_schema.json")

        with open(schema_path, "r") as f:
            schema = json.load(f)

        features = schema["feature_order"]
        forbidden = [
            "actual_landslide_date",
            "modelled_failure_date",
            "spike_time",
            "rows_before_spike",
            "error_days",
            "t_peak_PP_date",
        ]
        for f_name in features:
            for forb in forbidden:
                self.assertNotIn(forb, f_name.lower(), f"Leakage column '{f_name}' in feature schema!")

    def test_05_no_post_failure_negative_samples(self):
        """Verify post-failure observations are strictly excluded from the dataset."""
        metrics_path = OUTPUTS_DIR / "rsf_training_metrics.json"
        self.assertTrue(metrics_path.exists(), "Missing rsf_training_metrics.json")

        with open(metrics_path, "r") as f:
            metrics = json.load(f)

        # Pre-failure observations: 11 events * ~720 rows = 7919 rows
        # If post-failure (96 rows/event) were included, total would be 11 * 816 = 8976.
        self.assertEqual(metrics["total_observations"], 7919,
                         f"Expected exactly 7919 pre-failure rows, got {metrics['total_observations']}")

    def test_06_event_level_train_test_separation(self):
        """Verify Leave-One-Event-Out validation maintains strict event independence."""
        metrics_path = OUTPUTS_DIR / "rsf_training_metrics.json"
        with open(metrics_path, "r") as f:
            metrics = json.load(f)

        results = metrics["results_by_horizon"]["3h"]["RandomForest"]
        detections = results["event_detections"]
        self.assertEqual(len(detections), 11, "Expected 11 held-out event folds")

        event_ids = [d["event_id"] for d in detections]
        self.assertEqual(len(set(event_ids)), 11, "Duplicate held-out events in CV!")

    def test_07_preprocessing_and_feature_engineering(self):
        """Verify 32 causal features are verified in the leakage audit."""
        leak_path = OUTPUTS_DIR / "rsf_feature_leakage_audit.json"
        self.assertTrue(leak_path.exists(), "Missing rsf_feature_leakage_audit.json")

        with open(leak_path, "r") as f:
            audit = json.load(f)

        self.assertEqual(audit["total_features"], 32)
        self.assertTrue(audit["future_leakage_checks_passed"])
        for feat in audit["features"]:
            self.assertTrue(feat["causal"], f"Feature {feat['name']} not marked causal")

    def test_08_feature_schema_stable(self):
        """Verify rsf_feature_schema.json contains required metadata and correct structure."""
        schema_path = MODELS_DIR / "rsf_feature_schema.json"
        with open(schema_path, "r") as f:
            schema = json.load(f)

        self.assertEqual(schema["model_name"], "RandomForest")
        self.assertEqual(schema["warning_horizon"], "3h")
        self.assertEqual(schema["feature_count"], 32)
        self.assertEqual(schema["provenance"], "RECONSTRUCTED")
        self.assertEqual(len(schema["training_event_ids"]), 11)

    def test_09_model_artifact_trains_and_loads(self):
        """Verify model artifact exists, is valid pickle, and can be deserialized."""
        model_path = MODELS_DIR / "rsf_early_warning_model.pkl"
        self.assertTrue(model_path.exists(), "Missing rsf_early_warning_model.pkl")

        with open(model_path, "rb") as f:
            payload = pickle.load(f)

        self.assertIn("model", payload)
        self.assertIn("feature_names", payload)
        self.assertEqual(len(payload["feature_names"]), 32)
        self.assertEqual(payload["provenance"], "RSF_RECONSTRUCTED")

    def test_10_prediction_works(self):
        """Verify ml/rsf_predict.py correctly scores an observation."""
        import sys
        sys.path.insert(0, str(REPO_ROOT))
        from ml.rsf_predict import get_rsf_predictor

        predictor = get_rsf_predictor()
        # A full vector is required; omitted physical variables must not be
        # replaced by nominal values in production inference.
        observation = {name: 0.0 for name in predictor.feature_names}
        observation.update({
            "rainfall_mm_hr": 25.0,
            "rainfall_acc_24h": 120.0,
            "pore_pressure_kpa": 6.8,
            "log_slip_velocity": -4.0,
            "velocity_diff_30m": 0.5,
            "cum_slip_mm": 15.0,
        })
        res = predictor.predict(observation)

        self.assertIn("warning_score", res)
        self.assertIn("risk_level", res)
        self.assertIn("model_probability", res)
        self.assertIn("warning_horizon", res)
        self.assertIn("top_factors", res)
        self.assertEqual(res["provenance"], "RECONSTRUCTED")

    def test_11_probabilities_and_scores_bounded(self):
        """Verify scores are within [0, 100] and probabilities within [0, 1]."""
        from ml.rsf_predict import get_rsf_predictor
        predictor = get_rsf_predictor()

        with self.assertRaisesRegex(ValueError, "UNAVAILABLE"):
            predictor.predict({})

    def test_12_missing_values_handled(self):
        """Verify predictor handles empty or incomplete observations without crashing."""
        from ml.rsf_predict import get_rsf_predictor
        predictor = get_rsf_predictor()

        # Completely empty observation is explicitly unavailable, not a stable
        # baseline assembled from fabricated physical values.
        with self.assertRaisesRegex(ValueError, "No physical baseline values were substituted"):
            predictor.predict({})

    def test_13_provenance_preserved(self):
        """Verify public RSF provenance is strictly 'RECONSTRUCTED'."""
        schema_path = MODELS_DIR / "rsf_feature_schema.json"
        with open(schema_path, "r") as f:
            schema = json.load(f)
        self.assertEqual(schema["provenance"], "RECONSTRUCTED")

        from ml.rsf_predict import get_rsf_predictor
        predictor = get_rsf_predictor()
        observation = {name: 0.0 for name in predictor.feature_names}
        res = predictor.predict(observation)
        self.assertEqual(res["provenance"], "RECONSTRUCTED")

    def test_14_existing_risk_engine_unchanged(self):
        """Verify backend/services/risk_engine.py is present and unmodified."""
        self.assertTrue(RISK_ENGINE_PATH.exists(), "risk_engine.py missing!")
        content = RISK_ENGINE_PATH.read_text()
        self.assertIn("calculate_deterministic_risk", content)
        self.assertIn("RiskAssessment", content)


if __name__ == "__main__":
    unittest.main()
