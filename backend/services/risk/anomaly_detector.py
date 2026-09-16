"""
SIH26001 - Phase 4.2: Time Series Anomaly Detection Engine
Transparent anomaly detection using Scikit-Learn IsolationForest with robust
statistical fallback (Median Absolute Deviation / Robust Z-score).
Handles insufficient data gracefully without blind over-fitting.
"""

from typing import List, Dict, Any, Optional
import numpy as np

try:
    from sklearn.ensemble import IsolationForest
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False

from .types import AnomalyResult


class TimeSeriesAnomalyDetector:
    """
    Detects multivariate anomalies across rainfall, pore pressure,
    ground movement, vibration, and tilt.
    """

    MIN_SAMPLES_FOR_ML = 15  # Minimum observations required for Isolation Forest
    MIN_SAMPLES_FOR_STATS = 5  # Minimum observations for robust statistical z-score

    FEATURES_DEFAULT = [
        "rainfall_mm_hr",
        "pore_pressure_kpa",
        "ground_movement_mm",
        "vibration_g",
        "tilt_deg",
    ]

    def __init__(self, contamination: float = 0.05):
        self.contamination = contamination

    def detect_anomalies(
        self,
        current_observation: Dict[str, float],
        history_observations: List[Dict[str, float]],
        feature_keys: Optional[List[str]] = None,
    ) -> AnomalyResult:
        """
        Evaluates current observation against historical window.
        Returns AnomalyResult with anomaly_score in [0.0, 1.0].
        """
        keys = feature_keys or self.FEATURES_DEFAULT
        # Filter available feature keys present in current observation with non-None values
        active_keys = [
            k for k in keys
            if k in current_observation and current_observation[k] is not None
        ]

        if not active_keys:
            return AnomalyResult(
                anomaly_score=0.0,
                is_anomaly=False,
                features_used=[],
                data_quality="INSUFFICIENT_DATA",
                provenance="UNAVAILABLE",
                method="none",
            )

        # Build feature matrix from history
        history_rows = []
        for obs in history_observations:
            row = []
            valid = True
            for k in active_keys:
                v = obs.get(k)
                if v is None or np.isnan(v):
                    valid = False
                    break
                row.append(float(v))
            if valid:
                history_rows.append(row)

        sample_count = len(history_rows)

        # 1. Check if insufficient data
        if sample_count < self.MIN_SAMPLES_FOR_STATS:
            return AnomalyResult(
                anomaly_score=0.0,
                is_anomaly=False,
                features_used=active_keys,
                data_quality="INSUFFICIENT_DATA",
                provenance="STATISTICAL_BASELINE",
                method="insufficient_data (n < 5)",
            )

        curr_vector = np.array([current_observation[k] for k in active_keys], dtype=np.float64)
        X_hist = np.array(history_rows, dtype=np.float64)

        # 2. If sufficient samples and scikit-learn is available, use IsolationForest
        if sample_count >= self.MIN_SAMPLES_FOR_ML and SKLEARN_AVAILABLE:
            try:
                # Append current observation for fitting context
                X_all = np.vstack([X_hist, curr_vector.reshape(1, -1)])
                model = IsolationForest(
                    contamination=self.contamination,
                    random_state=42,
                    n_estimators=50
                )
                model.fit(X_all)
                df = float(model.decision_function(curr_vector.reshape(1, -1))[0])
                is_anomaly = bool(model.predict(curr_vector.reshape(1, -1))[0] == -1)
                if is_anomaly:
                    # Anomaly: scale from 0.5 to 1.0 based on negative decision_function distance
                    norm_score = float(np.clip(0.5 + abs(df) * 2.5, 0.5, 1.0))
                else:
                    # Inlier: scale down towards 0.0
                    norm_score = float(np.clip(max(0.0, 0.15 - df), 0.0, 0.2))

                return AnomalyResult(
                    anomaly_score=round(norm_score, 3),
                    is_anomaly=is_anomaly,
                    features_used=active_keys,
                    data_quality="HIGH",
                    provenance="UNSUPERVISED_ANOMALY_DETECTION (IsolationForest)",
                    method=f"Unsupervised Anomaly Detection: IsolationForest (n={sample_count})",
                )
            except Exception:
                pass  # Fallback to statistical detector

        # 3. Transparent Robust Statistical Method (Median Absolute Deviation)
        # Compute z-scores using median and MAD (resistant to outliers)
        medians = np.median(X_hist, axis=0)
        deviations = np.abs(X_hist - medians)
        mads = np.median(deviations, axis=0)
        # Avoid division by zero: if MAD is zero, fallback to std or 1e-4
        mads = np.where(mads < 1e-4, np.std(X_hist, axis=0) + 1e-4, mads)

        robust_z_scores = np.abs(curr_vector - medians) / (1.4826 * mads)
        max_z = float(np.max(robust_z_scores))

        is_anomaly = max_z >= 3.0
        if is_anomaly:
            norm_score = float(np.clip(0.5 + (max_z - 3.0) / 4.0, 0.5, 1.0))
        else:
            norm_score = float(np.clip(max_z / 15.0, 0.0, 0.2))

        return AnomalyResult(
            anomaly_score=round(norm_score, 3),
            is_anomaly=is_anomaly,
            features_used=active_keys,
            data_quality="MEDIUM" if sample_count >= self.MIN_SAMPLES_FOR_STATS else "INSUFFICIENT_DATA",
            provenance="TRANSPARENT_STATISTICAL (Robust MAD Z-Score)",
            method=f"Robust MAD (max_z={max_z:.2f}, n={sample_count})",
        )
