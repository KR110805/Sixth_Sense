"""
SIH26001 - Phase 4.3.2: RSF Early-Warning Prediction Engine

Provides inference for rate-and-state friction (RSF) physical landslide failure predictions.
Uses the trained Random Forest model (ml/models/rsf_early_warning_model.pkl).

Scientific Governance:
- Provenance: 'RSF_RECONSTRUCTED'
- Probabilities are explicitly designated as 'model probability estimates'
- Evaluates hydromechanical and kinematic precursors (pore pressure, slip velocity, rainfall)
"""

import os
import json
import pickle
from pathlib import Path
from typing import Dict, Any, List, Optional
import numpy as np

REPO_ROOT = Path(__file__).resolve().parent.parent
MODEL_PATH = REPO_ROOT / "ml" / "models" / "rsf_early_warning_model.pkl"
SCHEMA_PATH = REPO_ROOT / "ml" / "models" / "rsf_feature_schema.json"


class RSFEarlyWarningPredictor:
    """Predictor for RSF-based landslide failure early warning."""

    def __init__(self, model_path: Optional[Path] = None, schema_path: Optional[Path] = None):
        self.model_path = model_path or MODEL_PATH
        self.schema_path = schema_path or SCHEMA_PATH
        self.model_payload = None
        self.schema = None
        self._load()

    def _load(self):
        if not self.model_path.exists():
            raise FileNotFoundError(f"RSF model artifact not found at {self.model_path}")
        if not self.schema_path.exists():
            raise FileNotFoundError(f"RSF schema not found at {self.schema_path}")

        with open(self.model_path, "rb") as f:
            self.model_payload = pickle.load(f)

        with open(self.schema_path, "r") as f:
            self.schema = json.load(f)

        self.model = self.model_payload["model"]
        self.feature_names = self.model_payload["feature_names"]
        self.warning_horizon = self.model_payload["warning_horizon"]
        self.scaler = self.model_payload.get("scaler", None)

    def predict(self, observation: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs inference on a single dictionary of features.
        Accepts raw or precomputed features.
        Returns early-warning assessment.
        """
        # Build feature vector
        vector = []
        missing_count = 0
        feature_contributions = []

        for feat in self.feature_names:
            if feat in observation and observation[feat] is not None:
                val = float(observation[feat])
            else:
                # Default fallbacks based on physical baseline
                missing_count += 1
                if "log_slip_velocity" in feat:
                    val = -8.0  # Stable creep (~1e-8 m/s)
                elif "pore_pressure" in feat:
                    val = 0.0
                elif "slope_angle" in feat:
                    val = 35.0
                elif "depth" in feat:
                    val = 2.0
                else:
                    val = 0.0
            vector.append(val)

        X = np.array([vector], dtype=float)

        if self.scaler is not None:
            X = self.scaler.transform(X)

        # Model probability estimate
        if hasattr(self.model, "predict_proba"):
            prob = float(self.model.predict_proba(X)[0, 1])
        else:
            raw_score = float(self.model.decision_function(X)[0])
            prob = 1.0 / (1.0 + np.exp(-raw_score))

        # Warning score scaled to 0-100
        warning_score = round(prob * 100.0, 2)

        # Risk level determination
        if warning_score >= 80.0:
            risk_level = "CRITICAL"
        elif warning_score >= 50.0:
            risk_level = "HIGH"
        elif warning_score >= 25.0:
            risk_level = "MODERATE"
        else:
            risk_level = "LOW"

        # Identify top contributing factors from feature values & importances
        if hasattr(self.model, "feature_importances_"):
            importances = self.model.feature_importances_
            ranked = sorted(zip(self.feature_names, vector, importances), key=lambda x: x[2], reverse=True)
            top_factors = [
                {
                    "feature": f,
                    "value": round(float(v), 4),
                    "importance": round(float(imp), 4),
                    "description": f"Precursor influence: {f} = {v:.4f}",
                }
                for f, v, imp in ranked[:4]
            ]
        else:
            top_factors = []

        data_completeness = round(1.0 - (missing_count / max(len(self.feature_names), 1)), 4)

        return {
            "warning_score": warning_score,
            "risk_level": risk_level,
            "model_probability": round(prob, 4),
            "probability_interpretation": "model probability estimate (uncalibrated empirical estimate)",
            "warning_horizon": self.warning_horizon,
            "top_factors": top_factors,
            "data_completeness": data_completeness,
            "model_version": "rsf-rf-v1.0",
            "provenance": "RSF_RECONSTRUCTED",
        }


_PREDICTOR_INSTANCE = None


def get_rsf_predictor() -> RSFEarlyWarningPredictor:
    """Singleton getter for the RSF Early-Warning predictor."""
    global _PREDICTOR_INSTANCE
    if _PREDICTOR_INSTANCE is None:
        _PREDICTOR_INSTANCE = RSFEarlyWarningPredictor()
    return _PREDICTOR_INSTANCE


if __name__ == "__main__":
    predictor = get_rsf_predictor()
    # Test with baseline stable observation
    stable_obs = {
        "rainfall_mm_hr": 0.0,
        "rainfall_acc_24h": 0.0,
        "pore_pressure_kpa": 0.0,
        "log_slip_velocity": -8.0,
        "velocity_diff_30m": 0.0,
        "cum_slip_mm": 0.018,
        "slope_angle_deg": 35.0,
        "depth_m": 2.0,
    }
    res_stable = predictor.predict(stable_obs)
    print("Stable observation prediction:")
    print(json.dumps(res_stable, indent=2))

    # Test with pre-failure runaway observation
    runaway_obs = {
        "rainfall_mm_hr": 15.0,
        "rainfall_acc_24h": 85.0,
        "pore_pressure_kpa": 6.5,
        "pore_pressure_rate_3h": 0.8,
        "log_slip_velocity": -4.2,  # Creep acceleration
        "velocity_diff_30m": 0.5,
        "cum_slip_mm": 12.5,
        "slope_angle_deg": 35.0,
        "depth_m": 2.0,
    }
    res_runaway = predictor.predict(runaway_obs)
    print("\nRunaway precursor prediction:")
    print(json.dumps(res_runaway, indent=2))
