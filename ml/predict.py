"""
SIH26001 - Phase 4.3: Landslide Susceptibility ML Inference Module

Loads the trained Random Forest classifier and feature schema to provide
standardized susceptibility predictions on new slope unit covariate inputs.

Scientific Governance:
- Accepts exactly the 33 validated features in exact schema order.
- Rejects missing, extra, or forbidden data leakage features.
- Output is explicitly designated as 'ML susceptibility score' (not uncalibrated probability).
- The deterministic Risk Engine remains the operational real-time warning authority.
"""

import json
import pickle
import numpy as np
from pathlib import Path
from typing import Dict, Any, Union, List

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MODEL_PATH = REPO_ROOT / "ml" / "models" / "landslide_random_forest.pkl"
DEFAULT_SCHEMA_PATH = REPO_ROOT / "ml" / "models" / "feature_schema.json"

FORBIDDEN_LEAKAGE_FEATURES = {"fid", "ID", "SI", "lsd", "geom"}


class LandslideSusceptibilityPredictor:
    """
    Predictor for evaluating slope unit landslide susceptibility scores.
    """

    def __init__(
        self,
        model_path: Union[str, Path] = DEFAULT_MODEL_PATH,
        schema_path: Union[str, Path] = DEFAULT_SCHEMA_PATH,
    ):
        self.model_path = Path(model_path)
        self.schema_path = Path(schema_path)

        if not self.schema_path.exists():
            raise FileNotFoundError(f"Feature schema not found at: {self.schema_path}")

        with open(self.schema_path, "r") as f:
            self.schema = json.load(f)

        self.feature_names: List[str] = [feat["name"] for feat in self.schema["features"]]
        self.feature_count: int = len(self.feature_names)
        self.model_version: str = self.schema.get("model_version", "1.0.0")
        self.schema_version: str = self.schema.get("schema_version", "1.0.0")

        if not self.model_path.exists():
            raise FileNotFoundError(
                "Static susceptibility model artifact is unavailable. Place the trained artifact at "
                f"{self.model_path}."
            )

        with open(self.model_path, "rb") as f:
            self.model = pickle.load(f)

        model_feature_count = getattr(self.model, "n_features_in_", None)
        if model_feature_count is not None and model_feature_count != self.feature_count:
            raise ValueError(
                f"Model/schema feature-count mismatch: model expects {model_feature_count}, "
                f"but {self.schema_path} defines {self.feature_count}."
            )
        model_feature_names = getattr(self.model, "feature_names_in_", None)
        if model_feature_names is not None and list(model_feature_names) != self.feature_names:
            raise ValueError("Model/schema feature-order mismatch; inference was not performed.")

    def validate_features(self, features: Dict[str, Any]) -> np.ndarray:
        """
        Validates input dictionary against the exact 33 features schema.
        Ensures no forbidden leakage features are supplied.
        """
        # Check for forbidden leakage fields
        found_leakage = FORBIDDEN_LEAKAGE_FEATURES.intersection(features.keys())
        if found_leakage:
            raise ValueError(
                f"Data leakage violation: Forbidden features {list(found_leakage)} detected in input!"
            )

        # Check for missing features
        missing = [f for f in self.feature_names if f not in features]
        if missing:
            raise ValueError(f"Missing required features ({len(missing)}): {missing}")

        # Check for unexpected extra features
        unexpected = [f for f in features.keys() if f not in self.feature_names]
        if unexpected:
            raise ValueError(f"Unexpected unknown features ({len(unexpected)}): {unexpected}")

        # Construct feature vector in exact schema order
        vector = np.zeros((1, self.feature_count), dtype=np.float64)
        for i, name in enumerate(self.feature_names):
            val = features[name]
            if val is None or np.isnan(float(val)):
                raise ValueError(f"Feature '{name}' cannot be None or NaN")
            vector[0, i] = float(val)

        return vector

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculates the ML susceptibility score for a slope unit.
        """
        X = self.validate_features(features)
        proba = self.model.predict_proba(X)[0, 1]

        return {
            "model_name": "RandomForestClassifier",
            "model_version": self.model_version,
            "feature_schema_version": self.schema_version,
            "susceptibility_score": float(proba),
            "score_type": "ML susceptibility score",
            "classification": (
                "High Susceptibility"
                if proba >= 0.50
                else "Moderate Susceptibility"
                if proba >= 0.20
                else "Low Susceptibility"
            ),
            "governance_note": (
                "Static historical susceptibility score. Real-time dynamic early warnings "
                "are governed by the operational deterministic Risk Engine."
            ),
        }


# Global singleton instance for lazy loading
_predictor_instance = None


def get_predictor() -> LandslideSusceptibilityPredictor:
    global _predictor_instance
    if _predictor_instance is None:
        _predictor_instance = LandslideSusceptibilityPredictor()
    return _predictor_instance
