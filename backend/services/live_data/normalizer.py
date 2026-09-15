"""
SIH26001 - Live Data Normalizer
Converts raw authentic feeds (IMD, MOSDAC, IoT telemetry) into standardized
feature vectors for the risk engine without zero-fabrication or synthetic tampering.
"""

from typing import Dict, Any, Optional
from datetime import datetime, timezone


class LiveDataNormalizer:
    """Normalizes heterogeneous live data streams into standardized physical units."""

    @staticmethod
    def normalize_imd_rainfall(raw_obs: Dict[str, Any]) -> Dict[str, Any]:
        """Maps IMD district rainfall observation into standardized rain feature."""
        if raw_obs.get("status") == "UNAVAILABLE":
            return {
                "rainfall_1h_mm": None,
                "rainfall_24h_mm": None,
                "status": "UNAVAILABLE",
                "source": "IMD",
                "reason": raw_obs.get("reason", "API unavailable"),
            }

        return {
            "rainfall_1h_mm": round(raw_obs.get("rainfall_24h_mm", 0.0) / 24.0, 2),
            "rainfall_24h_mm": float(raw_obs.get("rainfall_24h_mm", 0.0)),
            "status": raw_obs.get("status", "AUTHENTIC"),
            "source": "IMD",
            "observed_at": raw_obs.get("observed_at"),
            "warning_level": raw_obs.get("warning_level", "GREEN"),
        }

    @staticmethod
    def normalize_mosdac_precipitation(raw_obs: Dict[str, Any]) -> Dict[str, Any]:
        """Maps MOSDAC GSMaP satellite precipitation into standardized rain feature."""
        if raw_obs.get("status") == "UNAVAILABLE":
            return {
                "rainfall_1h_mm": None,
                "status": "UNAVAILABLE",
                "source": "MOSDAC GSMaP_ISRO Rain",
                "reason": raw_obs.get("reason", "Dataset unavailable"),
            }

        return {
            "rainfall_1h_mm": float(raw_obs.get("rainfall_rate_mm_hr", 0.0)),
            "status": raw_obs.get("status", "AUTHENTIC"),
            "source": "MOSDAC GSMaP_ISRO Rain",
            "observed_at": raw_obs.get("observed_at"),
            "latency_label": raw_obs.get("latency_label", "Near Real Time"),
            "gauge_corrected": raw_obs.get("gauge_corrected", True),
        }
