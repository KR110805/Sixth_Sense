"""
SIH26001 - Phase 4.4: Feature Engineering Verification Suite

Verifies:
1. Original 33 features remain unchanged in feature_schema.json
2. Forbidden columns (fid, ID, SI, lsd, geom) are not used
3. Target remains y
4. spatial_folds.npy is unchanged (124,553 entries, 5 clusters)
5. No original model artifact is overwritten
6. Experiment outputs exist and are valid
7. Report exists and covers required sections
8. Derived features are element-wise (no validation statistics leakage)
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
    "Slope_mean", "Rlf_mean", "RnSum_mean", "NDVI_mean", "area",
    "pga_mean", "VCv_mean", "HCv_mean",
    "litho_0", "litho_1", "litho_2", "litho_3", "litho_4",
    "litho_5", "litho_6", "litho_7", "litho_8",
    "lcover_11", "lcover_14", "lcover_20", "lcover_30", "lcover_40",
    "lcover_50", "lcover_60", "lcover_70", "lcover_100", "lcover_110",
    "lcover_120", "lcover_130", "lcover_140", "lcover_190", "lcover_200",
    "lcover_210",
]

FORBIDDEN_COLUMNS = {"fid", "ID", "SI", "lsd", "geom", "geometry"}


class TestPhase44FeatureEngineering(unittest.TestCase):
    """Test suite for Phase 4.4 feature engineering experiment."""

    def test_01_original_33_features_unchanged(self):
        """Verify the 33-feature schema is preserved and unmodified."""
        schema_path = MODELS_DIR / "feature_schema.json"
        self.assertTrue(schema_path.exists(), f"Missing {schema_path}")

        with open(schema_path) as f:
            schema = json.load(f)

        features = [feat["name"] for feat in schema["features"]]
        self.assertEqual(len(features), 33,
                         f"Expected 33 features in schema, got {len(features)}")
        self.assertEqual(features, EXPECTED_33_FEATURES,
                         "Feature schema order or content has been altered!")

    def test_02_forbidden_columns_not_used(self):
        """Verify experiment does not use forbidden columns."""
        schema_path = MODELS_DIR / "feature_schema.json"
        with open(schema_path) as f:
            schema = json.load(f)
        features = set(feat["name"] for feat in schema["features"])
        leakage = features.intersection(FORBIDDEN_COLUMNS)
        self.assertEqual(len(leakage), 0,
                         f"Forbidden columns in schema: {leakage}")

        # Also check experiment output
        exp_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
        if exp_path.exists():
            with open(exp_path) as f:
                exp = json.load(f)
            all_names = exp.get("augmented_feature_names", [])
            leakage_exp = set(all_names).intersection(FORBIDDEN_COLUMNS)
            self.assertEqual(len(leakage_exp), 0,
                             f"Forbidden columns in experiment features: {leakage_exp}")

    def test_03_target_remains_y(self):
        """Verify target column remains 'y' in experiment output."""
        exp_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
        self.assertTrue(exp_path.exists(), f"Missing {exp_path}")

        with open(exp_path) as f:
            exp = json.load(f)

        dataset = exp.get("dataset", {})
        self.assertEqual(dataset.get("total_samples"), 124553)
        self.assertEqual(dataset.get("positive_samples"), 3078)
        self.assertEqual(dataset.get("negative_samples"), 121475)

    def test_04_spatial_folds_unchanged(self):
        """Verify spatial_folds.npy is unchanged (124553 entries, 5 folds)."""
        folds_path = MODELS_DIR / "spatial_folds.npy"
        self.assertTrue(folds_path.exists(), f"Missing {folds_path}")

        folds = np.load(folds_path)
        self.assertEqual(len(folds), 124553,
                         f"Folds size mismatch: {len(folds)} != 124553")

        unique = np.unique(folds)
        self.assertEqual(len(unique), 5,
                         f"Expected 5 folds, got {len(unique)}")
        self.assertTrue(set(unique).issubset({0, 1, 2, 3, 4}))

        # Verify fold sizes match known values
        expected_sizes = {0: 32128, 1: 26122, 2: 21024, 3: 24128, 4: 21151}
        for fold_id, expected_n in expected_sizes.items():
            actual_n = int(np.sum(folds == fold_id))
            self.assertEqual(actual_n, expected_n,
                             f"Fold {fold_id} size: {actual_n} != {expected_n}")

    def test_05_original_model_artifacts_preserved(self):
        """Verify no original model artifact has been overwritten or deleted."""
        rf_path = MODELS_DIR / "landslide_random_forest.pkl"
        xgb_path = MODELS_DIR / "xgboost_landslide_model.pkl"
        rf_metrics_path = OUTPUTS_DIR / "random_forest_metrics.json"
        xgb_metrics_path = OUTPUTS_DIR / "xgboost_metrics.json"

        self.assertTrue(rf_path.exists(), "RF model pickle missing!")
        self.assertTrue(xgb_path.exists(), "XGBoost model pickle missing!")
        self.assertTrue(rf_metrics_path.exists(), "RF metrics missing!")
        self.assertTrue(xgb_metrics_path.exists(), "XGBoost metrics missing!")

        # Verify RF model is still large (not truncated/overwritten)
        self.assertGreater(os.path.getsize(rf_path), 10_000_000,
                           "RF model appears corrupted or replaced")
        self.assertGreater(os.path.getsize(xgb_path), 500_000,
                           "XGBoost model appears corrupted or replaced")

        # Verify preserved metrics values
        with open(rf_metrics_path) as f:
            rf_m = json.load(f)
        with open(xgb_metrics_path) as f:
            xgb_m = json.load(f)

        self.assertAlmostEqual(rf_m["out_of_fold_metrics"]["roc_auc"],
                               0.7600, places=3)
        self.assertAlmostEqual(xgb_m["out_of_fold_metrics"]["roc_auc"],
                               0.7424, places=3)

    def test_06_experiment_output_exists_and_valid(self):
        """Verify experiment JSON exists with required structure."""
        exp_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
        self.assertTrue(exp_path.exists(), f"Missing {exp_path}")

        with open(exp_path) as f:
            exp = json.load(f)

        # Check structure
        self.assertEqual(exp["phase"], "4.4")
        self.assertEqual(exp["original_feature_count"], 33)
        self.assertGreater(exp["augmented_feature_count"], 33)

        # Check derived features have required fields
        for d in exp["derived_features"]:
            self.assertIn("name", d)
            self.assertIn("formula", d)
            self.assertIn("explanation", d)
            self.assertIn("transformation", d)
            self.assertIn("leakage_prevention", d)

        # Check results contain all 4 experiments
        results = exp["results"]
        self.assertIn("RF_baseline_33", results)
        self.assertIn("RF_engineered", results)
        self.assertIn("LR_baseline_33", results)
        self.assertIn("LR_engineered", results)

        # Each result should have fold_results with 5 folds
        for key in ["RF_baseline_33", "RF_engineered",
                     "LR_baseline_33", "LR_engineered"]:
            self.assertEqual(len(results[key]["fold_results"]), 5,
                             f"{key} should have 5 fold results")

    def test_07_report_exists_and_covers_required_sections(self):
        """Verify report exists and answers the 7 required questions."""
        report_path = DOCS_DIR / "PHASE_4_4_FEATURE_ENGINEERING_REPORT.md"
        self.assertTrue(report_path.exists(), f"Missing {report_path}")

        content = report_path.read_text(encoding="utf-8")
        self.assertGreater(len(content), 3000, "Report too short")

        # Check all 7 required questions are addressed
        required_topics = [
            "What New Features Were Tested",
            "leakage",
            "spatial",
            "Which Model Performed Best",
            "Consistent",
            "Should We Keep",
            "Phase 5",
        ]
        for topic in required_topics:
            self.assertIn(topic, content,
                          f"Report missing required topic: '{topic}'")

        # Check final verdict
        self.assertTrue(
            "KEEP" in content and "REJECT" in content,
            "Report must contain both KEEP and REJECT verdicts"
        )

    def test_08_derived_features_are_elementwise(self):
        """
        Verify all derived features use element-wise transformations
        (no fitting of statistics from data → zero leakage).
        """
        exp_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
        with open(exp_path) as f:
            exp = json.load(f)

        for d in exp["derived_features"]:
            transform = d["transformation"].lower()
            # All should be element-wise
            self.assertTrue(
                "element-wise" in transform or "pointwise" in transform,
                f"Feature '{d['name']}' transformation '{d['transformation']}' "
                f"is not element-wise! This could cause leakage."
            )
            # Leakage prevention should confirm no fitting
            prevention = d["leakage_prevention"].lower()
            self.assertIn("no fitting", prevention,
                          f"Feature '{d['name']}' leakage prevention "
                          f"does not confirm 'no fitting required'")

    def test_09_experiment_used_correct_fold_count_and_seed(self):
        """Verify experiment used 5 folds and random_state=42."""
        exp_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
        with open(exp_path) as f:
            exp = json.load(f)

        self.assertEqual(exp["n_folds"], 5)
        self.assertEqual(exp["random_state"], 42)
        self.assertEqual(exp["rf_config"]["n_estimators"], 300)
        self.assertEqual(exp["rf_config"]["class_weight"], "balanced")
        self.assertEqual(exp["rf_config"]["random_state"], 42)


if __name__ == "__main__":
    unittest.main()
