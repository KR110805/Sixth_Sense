"""
SIH26001 - Phase 4.2: Data Quality & Missingness Module
Strictly tracks data availability, signal freshness, and prevents silent conversion of missing data to 0.
"""

from typing import Dict, Any, List, Optional, Tuple
from .types import DataQualityAssessment


class DataQualityEvaluator:
    """
    Evaluates signal completeness and uncertainty for risk modeling.
    Enforces that UNAVAILABLE values are never fabricated or converted to zero.
    """

    # Core channels considered in multi-source fusion
    CHANNELS = {
        "terrain_morphometry": {"weight": 0.25, "critical": True},
        "rainfall_gauge_satellite": {"weight": 0.30, "critical": True},
        "geotechnical_kinematics": {"weight": 0.25, "critical": True},
        "soil_wetness_index": {"weight": 0.10, "critical": False},
        "satellite_change_detection": {"weight": 0.10, "critical": False},
    }

    @classmethod
    def evaluate(
        cls,
        has_terrain: bool,
        has_rainfall: bool,
        has_ground: bool,
        has_soil: bool,
        has_satellite: bool,
        rainfall_missing_flag: bool = False,
    ) -> DataQualityAssessment:
        missing_features: List[str] = []
        active_weight = 0.0

        if has_terrain:
            active_weight += cls.CHANNELS["terrain_morphometry"]["weight"]
        else:
            missing_features.append("Terrain Morphometry (Bhuvan CartoDEM)")

        if has_rainfall:
            # If rainfall is present but has missing hours in window, scale slightly
            rain_factor = 0.85 if rainfall_missing_flag else 1.0
            active_weight += cls.CHANNELS["rainfall_gauge_satellite"]["weight"] * rain_factor
            if rainfall_missing_flag:
                missing_features.append("Rainfall Hourly History (Partial Gaps in 72h Window)")
        else:
            missing_features.append("Rainfall Telemetry (MOSDAC GSMaP)")

        if has_ground:
            active_weight += cls.CHANNELS["geotechnical_kinematics"]["weight"]
        else:
            missing_features.append("Geotechnical In-situ Sensors")

        if has_soil:
            active_weight += cls.CHANNELS["soil_wetness_index"]["weight"]
        else:
            missing_features.append("Soil Wetness Index (Excluded by official MOSDAC 5°N–24°N extent)")

        if has_satellite:
            active_weight += cls.CHANNELS["satellite_change_detection"]["weight"]
        else:
            missing_features.append("Satellite Change Detection (No fresh SAR/Optical baseline)")

        completeness_pct = round(active_weight * 100.0, 1)

        # Determine overall assessment quality status
        if not has_terrain or not has_rainfall:
            overall_status = "INSUFFICIENT_DATA"
            notes = "Critical environmental baseline data missing. Risk assessment unreliable."
        elif completeness_pct >= 80.0:
            overall_status = "HIGH"
            notes = "High multi-sensor data availability across terrain, rainfall, and geotechnical channels."
        elif completeness_pct >= 55.0:
            overall_status = "MEDIUM"
            notes = (
                "Moderate assessment confidence: Core terrain, rainfall, and kinematics are active. "
                "Regional soil wetness is UNAVAILABLE due to official MOSDAC extent."
            )
        else:
            overall_status = "LOW"
            notes = "Substantial missing data channels. Risk score based primarily on available partial features."

        return DataQualityAssessment(
            completeness_pct=completeness_pct,
            missing_features=missing_features,
            overall_status=overall_status,
            confidence_notes=notes,
        )

    @staticmethod
    def assert_no_zero_fabrication(field_name: str, value: Any, status: str) -> None:
        """
        CRITICAL RULE: Never silently convert UNAVAILABLE -> 0.
        """
        if status == "UNAVAILABLE" and value is not None:
            raise ValueError(
                f"Provenance integrity violation: '{field_name}' has status UNAVAILABLE but was assigned {value!r}."
            )
