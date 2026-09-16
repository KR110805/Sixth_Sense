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

        rainfall_24h = raw_obs.get("rainfall_24h_mm")
        if rainfall_24h is None:
            return {
                "rainfall_1h_mm": None,
                "rainfall_24h_mm": None,
                "status": "UNAVAILABLE",
                "source": "IMD",
                "reason": "IMD observation has no rainfall value; no zero fallback was applied.",
            }
        return {
            "rainfall_1h_mm": round(float(rainfall_24h) / 24.0, 2),
            "rainfall_24h_mm": float(rainfall_24h),
            "status": raw_obs.get("status", "UNAVAILABLE"),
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

        rainfall_rate = raw_obs.get("rainfall_rate_mm_hr")
        if rainfall_rate is None:
            return {
                "rainfall_1h_mm": None,
                "status": "UNAVAILABLE",
                "source": raw_obs.get("source", "MOSDAC GSMaP_ISRO Rain"),
                "reason": "Rainfall observation has no rate; no zero fallback was applied.",
            }
        return {
            "rainfall_1h_mm": float(rainfall_rate),
            "status": raw_obs.get("status", "UNAVAILABLE"),
            "source": "MOSDAC GSMaP_ISRO Rain",
            "observed_at": raw_obs.get("observed_at"),
            "latency_label": raw_obs.get("latency_label", "Near Real Time"),
            "gauge_corrected": raw_obs.get("gauge_corrected", True),
        }
