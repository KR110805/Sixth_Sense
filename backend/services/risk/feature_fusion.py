"""
SIH26001 - Phase 4.2: Feature Fusion Engine
Fuses multi-scale observations: PostGIS environmental_features + sensor_readings + CartoDEM terrain
into a unified FusedFeatures representation. Supports counterfactual what-if scenario simulations.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from .types import (
    FusedFeatures,
    TerrainMetrics,
    RainfallMetrics,
    SoilMetrics,
    GroundMetrics,
    SatelliteMetrics,
    DataQualityAssessment,
    WhatIfScenarioInput,
    WhatIfScenarioOutput,
    RiskAssessmentOutput,
)
from .susceptibility import TerrainSusceptibilityEngine
from .dynamic_hazard import DynamicHazardEngine
from .anomaly_detector import TimeSeriesAnomalyDetector
from .quality import DataQualityEvaluator
from .risk_model import RiskModelEngine
from .risk_explainer import RiskExplainer

try:
    from models.environmental_feature import EnvironmentalFeature
    from models.sensor_reading import SensorReading
except ImportError:
    try:
        from backend.models.environmental_feature import EnvironmentalFeature
        from backend.models.sensor_reading import SensorReading
    except ImportError:
        from ...models.environmental_feature import EnvironmentalFeature
        from ...models.sensor_reading import SensorReading


class FeatureFusionEngine:
    """
    Coordinates multi-source data fusion across environmental and geotechnical layers.
    """

    # Static baseline coordinates and topography for pilot sites
    PILOT_METADATA = {
        "guwahati": {"elevation_m": 55.4, "slope_deg": 12.8, "aspect_deg": 42.5, "curvature": -0.0014, "sensor_prefix": "NODE-GHY"},
        "shillong": {"elevation_m": 1525.0, "slope_deg": 34.2, "aspect_deg": 168.0, "curvature": 0.0031, "sensor_prefix": "NODE-SLG"},
        "tawang": {"elevation_m": 3048.0, "slope_deg": 41.6, "aspect_deg": 215.3, "curvature": 0.0048, "sensor_prefix": "NODE-TWA"},
    }

    def __init__(self):
        self.anomaly_detector = TimeSeriesAnomalyDetector()

    async def fuse_features_for_location(
        self,
        location: str,
        db: AsyncSession,
        target_timestamp: Optional[datetime] = None,
    ) -> FusedFeatures:
        """
        Fuses data for a given pilot location.
        """
        loc_key = location.lower().strip()
        if loc_key not in self.PILOT_METADATA:
            raise KeyError(f"Unknown pilot location '{location}'. Supported: {list(self.PILOT_METADATA.keys())}")

        site_meta = self.PILOT_METADATA[loc_key]
        now = target_timestamp or datetime.now(timezone.utc)

        # 1. Fetch latest EnvironmentalFeature from DB (with fallback if DB offline)
        env_record = None
        sensor_history = []
        try:
            env_stmt = (
                select(EnvironmentalFeature)
                .where(EnvironmentalFeature.location_name == loc_key)
                .order_by(desc(EnvironmentalFeature.timestamp))
                .limit(1)
            )
            env_res = await db.execute(env_stmt)
            env_record = env_res.scalar_one_or_none()

            # 2. Fetch recent SensorReading telemetry for in-situ signals
            sensor_stmt = (
                select(SensorReading)
                .where(SensorReading.sensor_id.like(f"{site_meta['sensor_prefix']}%"))
                .order_by(desc(SensorReading.timestamp))
                .limit(50)
            )
            sensor_res = await db.execute(sensor_stmt)
            sensor_history = sensor_res.scalars().all()
        except Exception:
            pass

        latest_sensor = sensor_history[0] if sensor_history else None

        # -------------------------------------------------------------
        # Component A: Terrain Metrics (reconstructed local benchmark baseline)
        # -------------------------------------------------------------
        slope = env_record.slope_deg if env_record and env_record.slope_deg is not None else site_meta["slope_deg"]
        elevation = env_record.elevation_m if env_record and env_record.elevation_m is not None else site_meta["elevation_m"]
        curvature = env_record.curvature if env_record and env_record.curvature is not None else site_meta["curvature"]
        aspect = env_record.aspect_deg if env_record and env_record.aspect_deg is not None else site_meta["aspect_deg"]

        susceptibility_val = TerrainSusceptibilityEngine.calculate_susceptibility(
            slope_deg=slope,
            curvature=curvature,
            elevation_m=elevation,
        )

        terrain_metrics = TerrainMetrics(
            slope_deg=slope,
            elevation_m=elevation,
            curvature=curvature,
            aspect_deg=aspect,
            susceptibility_score=susceptibility_val,
            provenance="RECONSTRUCTED",
        )

        # -------------------------------------------------------------
        # Component B: Rainfall Metrics (local generated GSMaP-format benchmark)
        # -------------------------------------------------------------
        rain_1h = env_record.rainfall_mm_hr if env_record and env_record.rainfall_mm_hr is not None else None
        rain_3h = env_record.rainfall_3h_mm if env_record else None
        rain_24h = env_record.rainfall_24h_mm if env_record else None
        rain_72h = env_record.rainfall_72h_mm if env_record else None
        missing_rain_flag = False
        if env_record and env_record.provenance:
            missing_rain_flag = env_record.provenance.get("rainfall", {}).get("missing_data_indicator", False)

        rain_hazard = DynamicHazardEngine.calculate_rainfall_hazard(
            rainfall_1h_mm=rain_1h,
            rainfall_24h_mm=rain_24h,
            rainfall_72h_mm=rain_72h,
            intensity_trend="ACCELERATING" if rain_1h is not None and rain_1h > 15.0 else "STEADY",
        )

        rainfall_metrics = RainfallMetrics(
            rainfall_1h_mm=rain_1h,
            rainfall_3h_mm=rain_3h,
            rainfall_24h_mm=rain_24h,
            rainfall_72h_mm=rain_72h,
            anomaly_score=rain_hazard,
            intensity_trend="ACCELERATING" if rain_1h is not None and rain_1h > 15.0 else "STEADY",
            missing_data_indicator=missing_rain_flag,
            provenance=(env_record.provenance.get("rainfall", {}).get("status", "UNAVAILABLE") if env_record and env_record.provenance else "UNAVAILABLE"),
        )

        # -------------------------------------------------------------
        # Component C: Soil Metrics (MOSDAC SWI extent check)
        # Strictly preserves None and UNAVAILABLE without converting to 0
        # -------------------------------------------------------------
        soil_metrics = SoilMetrics(
            soil_wetness_index=None,
            soil_status="UNAVAILABLE",
            reason=(
                f"Pilot coordinates strictly outside official MOSDAC SWI bounding box (5°N–24°N, 68°E–90°E). "
                f"Value is NOT fabricated."
            ),
            provenance="UNAVAILABLE",
        )

        # -------------------------------------------------------------
        # Component D: Geotechnical Ground Metrics (In-situ telemetry)
        # -------------------------------------------------------------
        mov = latest_sensor.ground_movement_mm if latest_sensor and latest_sensor.ground_movement_mm is not None else None
        tilt = latest_sensor.tilt_deg if latest_sensor and latest_sensor.tilt_deg is not None else None
        pore = latest_sensor.pore_pressure_kpa if latest_sensor and latest_sensor.pore_pressure_kpa is not None else None
        vib = latest_sensor.vibration_g if latest_sensor and latest_sensor.vibration_g is not None else None

        ground_hazard = DynamicHazardEngine.calculate_ground_hazard(
            movement_mm=mov,
            tilt_deg=tilt,
            pore_pressure_kpa=pore,
            vibration_g=vib,
        )

        # Build geotechnical observations for ground anomaly detector
        history_obs = []
        for s in sensor_history:
            history_obs.append({
                "pore_pressure_kpa": s.pore_pressure_kpa,
                "ground_movement_mm": s.ground_movement_mm,
                "vibration_g": s.vibration_g,
                "tilt_deg": s.tilt_deg,
            })

        current_obs = {
            "pore_pressure_kpa": pore,
            "ground_movement_mm": mov,
            "vibration_g": vib,
            "tilt_deg": tilt,
        }

        anomaly_res = self.anomaly_detector.detect_anomalies(
            current_obs,
            history_obs,
            feature_keys=["pore_pressure_kpa", "ground_movement_mm", "vibration_g", "tilt_deg"],
        )

        # Combine kinematic hazard with anomaly score
        available_ground_scores = [
            score for score in (ground_hazard, anomaly_res.anomaly_score)
            if score is not None
        ]
        effective_ground_anomaly = max(available_ground_scores) if available_ground_scores else None

        ground_metrics = GroundMetrics(
            movement_mm=round(mov, 2) if mov is not None else None,
            vibration_g=round(vib, 3) if vib is not None else None,
            tilt_deg=round(tilt, 2) if tilt is not None else None,
            pore_pressure_kpa=round(pore, 2) if pore is not None else None,
            anomaly_score=round(effective_ground_anomaly, 4) if any(v is not None for v in (mov, tilt, pore, vib)) else None,
            status="SIMULATED" if latest_sensor else "UNAVAILABLE",
            reason=None if latest_sensor else "No sensor telemetry was available; no nominal readings were substituted.",
            provenance="SIMULATED" if latest_sensor else "UNAVAILABLE",
        )

        # -------------------------------------------------------------
        # Component E: Satellite Metrics
        # -------------------------------------------------------------
        satellite_metrics = SatelliteMetrics(
            change_score=None,
            status="UNAVAILABLE",
            reason="No fresh optical/SAR satellite pass available for this pilot window.",
            provenance="UNAVAILABLE",
        )

        # -------------------------------------------------------------
        # Component F: Data Quality & Uncertainty
        # -------------------------------------------------------------
        quality = DataQualityEvaluator.evaluate(
            has_terrain=True,
            has_rainfall=env_record is not None,
            has_ground=latest_sensor is not None,
            has_soil=False,  # UNAVAILABLE
            has_satellite=False,  # UNAVAILABLE
            rainfall_missing_flag=missing_rain_flag,
        )

        timestamp_to_use = env_record.timestamp if env_record else now

        return FusedFeatures(
            location=loc_key,
            timestamp=timestamp_to_use,
            terrain=terrain_metrics,
            rainfall=rainfall_metrics,
            soil=soil_metrics,
            ground=ground_metrics,
            satellite=satellite_metrics,
            data_quality=quality,
        )

    async def evaluate_what_if_scenario(
        self,
        scenario: WhatIfScenarioInput,
        db: AsyncSession,
    ) -> WhatIfScenarioOutput:
        """
        Executes a counterfactual what-if simulation by applying parameter multipliers
        to the baseline fused features without modifying live database records.
        """
        baseline_fused = await self.fuse_features_for_location(scenario.location, db)
        baseline_assessment = RiskModelEngine.calculate_assessment(baseline_fused, dispatch_alerts=False)

        # Clone and mutate fused features according to scenario multipliers
        mutated = baseline_fused.model_copy(deep=True)
        changed_factors = []

        if scenario.rainfall_multiplier != 1.0:
            if mutated.rainfall.rainfall_1h_mm is not None:
                mutated.rainfall.rainfall_1h_mm *= scenario.rainfall_multiplier
            if mutated.rainfall.rainfall_24h_mm is not None:
                mutated.rainfall.rainfall_24h_mm *= scenario.rainfall_multiplier
            if mutated.rainfall.rainfall_72h_mm is not None:
                mutated.rainfall.rainfall_72h_mm *= scenario.rainfall_multiplier

            # Recalculate rain hazard
            mutated.rainfall.anomaly_score = DynamicHazardEngine.calculate_rainfall_hazard(
                rainfall_1h_mm=mutated.rainfall.rainfall_1h_mm,
                rainfall_24h_mm=mutated.rainfall.rainfall_24h_mm,
                rainfall_72h_mm=mutated.rainfall.rainfall_72h_mm,
                intensity_trend="ACCELERATING" if scenario.rainfall_multiplier > 1.2 else mutated.rainfall.intensity_trend,
            )
            changed_factors.append(
                f"Rainfall × {scenario.rainfall_multiplier:.1f}" if mutated.rainfall.anomaly_score is not None
                else "Rainfall scenario unavailable: no observed rainfall baseline to modify"
            )

        if scenario.ground_movement_multiplier != 1.0:
            if mutated.ground.movement_mm is None:
                changed_factors.append("Ground-movement scenario unavailable: no observed telemetry baseline to modify")
            else:
                mutated.ground.movement_mm *= scenario.ground_movement_multiplier

            if mutated.ground.tilt_deg is None:
                pass
            else:
                mutated.ground.tilt_deg *= scenario.ground_movement_multiplier

            if mutated.ground.movement_mm is not None:
                mutated.ground.anomaly_score = DynamicHazardEngine.calculate_ground_hazard(
                    movement_mm=mutated.ground.movement_mm,
                    tilt_deg=mutated.ground.tilt_deg,
                    pore_pressure_kpa=mutated.ground.pore_pressure_kpa,
                    vibration_g=mutated.ground.vibration_g,
                )
                changed_factors.append(f"Ground Movement × {scenario.ground_movement_multiplier:.1f}")

        if scenario.slope_delta_deg != 0.0:
            mutated.terrain.slope_deg = max(0.0, min(90.0, mutated.terrain.slope_deg + scenario.slope_delta_deg))
            mutated.terrain.susceptibility_score = TerrainSusceptibilityEngine.calculate_susceptibility(
                slope_deg=mutated.terrain.slope_deg,
                curvature=mutated.terrain.curvature,
                elevation_m=mutated.terrain.elevation_m,
            )
            sign = "+" if scenario.slope_delta_deg > 0 else ""
            changed_factors.append(f"Slope {sign}{scenario.slope_delta_deg:.1f}°")

        if not changed_factors:
            changed_factors.append("No multipliers altered (Identical to baseline)")

        scenario_assessment = RiskModelEngine.calculate_assessment(mutated, dispatch_alerts=False)

        delta = scenario_assessment.risk_score - baseline_assessment.risk_score

        explanation = RiskExplainer.explain_scenario(
            WhatIfScenarioOutput(
                location=scenario.location,
                baseline_score=baseline_assessment.risk_score,
                baseline_level=baseline_assessment.risk_level,
                scenario_score=scenario_assessment.risk_score,
                scenario_level=scenario_assessment.risk_level,
                delta_score=delta,
                changed_factors=changed_factors,
                is_scenario=True,
                label="COUNTERFACTUAL / SCENARIO",
                scenario_explanation="",
            )
        )

        return WhatIfScenarioOutput(
            location=scenario.location,
            baseline_score=baseline_assessment.risk_score,
            baseline_level=baseline_assessment.risk_level,
            scenario_score=scenario_assessment.risk_score,
            scenario_level=scenario_assessment.risk_level,
            delta_score=delta,
            changed_factors=changed_factors,
            is_scenario=True,
            label="COUNTERFACTUAL / SCENARIO",
            scenario_explanation=explanation,
        )


feature_fusion_engine = FeatureFusionEngine()
