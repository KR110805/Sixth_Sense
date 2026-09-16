"""
SIH26001 - Phase 4.2: Dynamic Hazard Engine
Evaluates time-varying environmental and geotechnical triggers:
rainfall accumulations/anomaly, ground displacement/kinematics,
soil wetness (if available), and satellite indicators.
"""

from typing import Dict, Any, Optional, Tuple


class DynamicHazardEngine:
    """
    Computes normalized dynamic hazard components in [0.0, 1.0].
    Preserves None for unavailable channels.
    """

    @classmethod
    def calculate_rainfall_hazard(
        cls,
        rainfall_1h_mm: Optional[float],
        rainfall_24h_mm: Optional[float] = None,
        rainfall_72h_mm: Optional[float] = None,
        intensity_trend: str = "STEADY",
    ) -> Optional[float]:
        """
        Normalized rainfall hazard in [0.0, 1.0].
        Thresholds derived from IMD / GSI landslide triggering benchmarks in NER:
        - 1h rate: 40 mm/hr (intense convective cloudburst)
        - 24h accumulation: 200 mm (critical triggering threshold)
        - 72h accumulation: 350 mm (deep antecedent pore saturation)
        """
        components = []
        if rainfall_1h_mm is not None:
            components.append((min(1.0, max(0.0, rainfall_1h_mm / 40.0)), 0.35))
        if rainfall_24h_mm is not None:
            components.append((min(1.0, max(0.0, rainfall_24h_mm / 200.0)), 0.40))
        if rainfall_72h_mm is not None:
            components.append((min(1.0, max(0.0, rainfall_72h_mm / 350.0)), 0.25))
        if not components:
            return None
        # Missing windows are excluded rather than converted to zero; retain the
        # intended relative weights by normalizing over the evidence that exists.
        active_weight = sum(weight for _, weight in components)
        combined = sum(value * weight for value, weight in components) / active_weight

        # Trend bonus
        if intensity_trend == "ACCELERATING":
            combined = min(1.0, combined + 0.10)
        elif intensity_trend == "DECELERATING":
            combined = max(0.0, combined - 0.05)

        return round(float(combined), 4)

    @classmethod
    def calculate_ground_hazard(
        cls,
        movement_mm: Optional[float],
        tilt_deg: Optional[float],
        pore_pressure_kpa: Optional[float],
        vibration_g: Optional[float],
    ) -> Optional[float]:
        """
        Normalized geotechnical hazard in [0.0, 1.0].
        Thresholds derived from slope stability extensometer & tiltmeter baselines:
        - Cumulative displacement: 20 mm (active shear plane failure)
        - Tilt change: 5.0 degrees (accelerating slope creep)
        - Pore water pressure: 35.0 kPa (hydrostatic destabilization)
        - Micro-vibration: 0.40 g (precursory micro-seismicity / shear acoustic emissions)
        """
        components = []
        if movement_mm is not None:
            components.append((min(1.0, max(0.0, movement_mm / 20.0)), 0.40))
        if tilt_deg is not None:
            components.append((min(1.0, max(0.0, tilt_deg - 0.5) / 4.5), 0.30))
        if pore_pressure_kpa is not None:
            components.append((min(1.0, max(0.0, pore_pressure_kpa - 8.0) / 27.0), 0.20))
        if vibration_g is not None:
            components.append((min(1.0, max(0.0, vibration_g / 0.40)), 0.10))
        if not components:
            return None
        active_weight = sum(weight for _, weight in components)
        combined = sum(value * weight for value, weight in components) / active_weight
        return round(float(min(1.0, max(0.0, combined))), 4)

    @classmethod
    def calculate_soil_hazard(
        cls,
        soil_wetness_index: Optional[float],
        soil_status: str = "UNAVAILABLE"
    ) -> Optional[float]:
        """
        Returns normalized soil wetness hazard if authentic/valid, or None if UNAVAILABLE.
        DOES NOT convert UNAVAILABLE to 0.
        """
        if soil_wetness_index is None or soil_status == "UNAVAILABLE":
            return None
        return round(float(min(1.0, max(0.0, soil_wetness_index))), 4)

    @classmethod
    def calculate_satellite_hazard(
        cls,
        satellite_change_score: Optional[float],
        status: str = "UNAVAILABLE"
    ) -> Optional[float]:
        """
        Returns normalized satellite change hazard if authentic, or None if UNAVAILABLE.
        DOES NOT convert UNAVAILABLE to 0.
        """
        if satellite_change_score is None or status == "UNAVAILABLE":
            return None
        return round(float(min(1.0, max(0.0, satellite_change_score))), 4)
