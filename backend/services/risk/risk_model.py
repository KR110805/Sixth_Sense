"""
SIH26001 - Phase 4.2: Risk Model Engine
Implements the transparent weighted prototype model:
  risk_score = 0.30 * terrain + 0.25 * rainfall + 0.20 * soil + 0.15 * ground + 0.10 * satellite
Normalizes all components to 0-1, dynamically handles missing channels without zero-fabrication,
maps to 0-100 score, assigns prototype severity, and triggers alert dispatch when needed.
"""

from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone
import math

from .types import (
    FusedFeatures,
    ContributingFactor,
    RiskAssessmentOutput,
)
from .quality import DataQualityEvaluator

PILOT_COORDS = {
    "guwahati": (26.1445, 91.7362),
    "shillong": (25.5788, 91.8933),
    "tawang": (27.5861, 91.8694),
}

try:
    from schemas.alert import AlertPayload
    from services.alert_service import alert_service
except ImportError:
    try:
        from backend.schemas.alert import AlertPayload
        from backend.services.alert_service import alert_service
    except ImportError:
        from ..alert_service import alert_service


class RiskModelEngine:
    """
    Transparent mathematical risk engine.
    Produces assessment scores [0, 100], NOT probabilities.
    """

    MODEL_VERSION = "4.2.0-prototype"

    # Base formula weights
    WEIGHTS = {
        "terrain_susceptibility": 0.30,
        "rainfall_anomaly": 0.25,
        "soil_instability": 0.20,
        "ground_movement_anomaly": 0.15,
        "satellite_change": 0.10,
    }

    # Prototype demo severity thresholds
    SEVERITY_THRESHOLDS = [
        (20, "LOW"),
        (50, "MODERATE"),
        (75, "HIGH"),
        (100, "CRITICAL"),
    ]

    @classmethod
    def classify_severity(cls, score: int) -> str:
        for threshold, level in cls.SEVERITY_THRESHOLDS:
            if score <= threshold:
                return level
        return "CRITICAL"

    @classmethod
    def calculate_assessment(
        cls,
        fused: FusedFeatures,
        prev_score: Optional[int] = None,
        dispatch_alerts: bool = True,
    ) -> RiskAssessmentOutput:
        """
        Calculates RiskAssessmentOutput from FusedFeatures.
        Enforces:
        - Strict bounds 0 to 100
        - No conversion of UNAVAILABLE data to zero
        - Dynamic weight normalization across active channels
        - Automatic AlertService dispatch for HIGH/CRITICAL if enabled
        """
        # Extract components in [0.0, 1.0]
        c_terrain = fused.terrain.susceptibility_score
        c_rain = fused.rainfall.anomaly_score
        c_ground = fused.ground.anomaly_score
        c_soil = fused.soil.soil_wetness_index  # may be None
        c_sat = fused.satellite.change_score   # may be None

        # Gather active factors and weights
        active_factors = []
        active_weight_sum = 0.0

        # Terrain baseline is included when present. It is not assumed authentic;
        # its provenance travels with the assessment.
        if c_terrain is not None:
            w_terrain = cls.WEIGHTS["terrain_susceptibility"]
            active_factors.append(("terrain", c_terrain, w_terrain))
            active_weight_sum += w_terrain

        if c_rain is not None:
            w_rain = cls.WEIGHTS["rainfall_anomaly"]
            active_factors.append(("rainfall", c_rain, w_rain))
            active_weight_sum += w_rain

        if c_ground is not None:
            w_ground = cls.WEIGHTS["ground_movement_anomaly"]
            active_factors.append(("ground", c_ground, w_ground))
            active_weight_sum += w_ground

        # Soil Wetness (optional: only included if validly available)
        if c_soil is not None and fused.soil.soil_status != "UNAVAILABLE":
            w_soil = cls.WEIGHTS["soil_instability"]
            active_factors.append(("soil", c_soil, w_soil))
            active_weight_sum += w_soil

        # Satellite change (optional: only included if validly available)
        if c_sat is not None and fused.satellite.status != "UNAVAILABLE":
            w_sat = cls.WEIGHTS["satellite_change"]
            active_factors.append(("satellite", c_sat, w_sat))
            active_weight_sum += w_sat

        # Weighted calculation renormalized over active weights
        raw_weighted_sum = sum(val * weight for _, val, weight in active_factors)
        normalized_score = raw_weighted_sum / active_weight_sum if active_weight_sum > 0 else 0.0

        # Scale to 0-100
        risk_score = int(min(100, max(0, round(normalized_score * 100.0))))
        risk_level = cls.classify_severity(risk_score)

        # Trend evaluation
        if prev_score is None:
            trend = "STABLE"
        else:
            delta = risk_score - prev_score
            if delta >= 15:
                trend = "CRITICAL_SPIKE"
            elif delta >= 5:
                trend = "RAPID_INCREASE"
            elif delta > 0:
                trend = "SLOW_INCREASE"
            else:
                trend = "STABLE"

        # Build Contributing Factors
        factors: List[ContributingFactor] = []

        # Helper for severity of individual factors
        def factor_sev(norm_val: float) -> str:
            if norm_val >= 0.75:
                return "CRITICAL"
            if norm_val >= 0.50:
                return "HIGH"
            if norm_val >= 0.20:
                return "MODERATE"
            return "LOW"

        # 1. Terrain
        if c_terrain is not None:
            p_terrain = round((c_terrain * w_terrain / active_weight_sum) * 100.0, 1)
            factors.append(
            ContributingFactor(
                name="Terrain Morphometry & Slope Susceptibility",
                score_contribution=round(c_terrain * 30.0, 1),
                weight_pct=p_terrain,
                severity=factor_sev(c_terrain),
                description=f"Slope: {fused.terrain.slope_deg:.1f}°, Elevation: {fused.terrain.elevation_m:.0f}m, Curvature: {fused.terrain.curvature:.4f}",
            )
            )

        # 2. Rainfall
        if c_rain is not None:
            p_rain = round((c_rain * w_rain / active_weight_sum) * 100.0, 1)
            rain_24h_str = f"{fused.rainfall.rainfall_24h_mm:.1f} mm" if fused.rainfall.rainfall_24h_mm is not None else "N/A"
            rain_1h_str = f"{fused.rainfall.rainfall_1h_mm:.1f} mm/hr" if fused.rainfall.rainfall_1h_mm is not None else "N/A"
            factors.append(
            ContributingFactor(
                name="Precipitation & Antecedent Accumulation",
                score_contribution=round(c_rain * 25.0, 1),
                weight_pct=p_rain,
                severity=factor_sev(c_rain),
                description=f"1h Rate: {rain_1h_str}, 24h Accum: {rain_24h_str}, Trend: {fused.rainfall.intensity_trend}",
            )
            )

        # 3. Ground Kinematics
        if c_ground is not None:
            p_ground = round((c_ground * w_ground / active_weight_sum) * 100.0, 1)
            movement = f"{fused.ground.movement_mm:.1f} mm" if fused.ground.movement_mm is not None else "N/A"
            tilt = f"{fused.ground.tilt_deg:.1f}°" if fused.ground.tilt_deg is not None else "N/A"
            pore = f"{fused.ground.pore_pressure_kpa:.1f} kPa" if fused.ground.pore_pressure_kpa is not None else "N/A"
            factors.append(
            ContributingFactor(
                name="Geotechnical Movement & Pore Pressure",
                score_contribution=round(c_ground * 15.0, 1),
                weight_pct=p_ground,
                severity=factor_sev(c_ground),
                description=f"Displacement: {movement}, Tilt: {tilt}, Pore Pressure: {pore}",
            )
            )

        # 4. Soil Wetness (if active)
        if c_soil is not None and fused.soil.soil_status != "UNAVAILABLE":
            p_soil = round((c_soil * w_soil / active_weight_sum) * 100.0, 1)
            factors.append(
                ContributingFactor(
                    name="Regional Soil Wetness Index",
                    score_contribution=round(c_soil * 20.0, 1),
                    weight_pct=p_soil,
                    severity=factor_sev(c_soil),
                    description=f"SWI: {c_soil:.2f} (MOSDAC SMAP 40km)",
                )
            )

        # Sort factors by impact
        factors.sort(key=lambda f: f.score_contribution, reverse=True)

        # Generate Transparent Explanation
        primary_driver = factors[0].name if factors else "No available evidence"
        primary_weight = factors[0].weight_pct if factors else 0.0
        explanation = (
            f"Prototype risk assessment score of {risk_score}/100 ({risk_level}) derived deterministically. "
            f"Primary hazard driver: {primary_driver} ({primary_weight}% contribution). "
            f"Data completeness: {fused.data_quality.completeness_pct}%. "
            f"Note: This score is a risk assessment index, not an operational landslide probability."
        )

        # Dispatch alert through authoritative AlertDecisionService if configured
        coordinates = PILOT_COORDS.get(fused.location.lower().strip())
        if dispatch_alerts and coordinates is not None:
            try:
                from services.alert_decision_service import alert_decision_service
                from schemas.risk_fusion import FusionResponse, EvidenceContribution, DataQualityReport
                source_map = {
                    "Terrain Morphometry & Slope Susceptibility": "susceptibility",
                    "Precipitation & Antecedent Accumulation": "environmental",
                    "Geotechnical Movement & Pore Pressure": "rsf_early_warning",
                    "Regional Soil Wetness Index": "environmental",
                    "Satellite Surface Change": "environmental",
                }
                ev_contribs = [
                    EvidenceContribution(
                        source=source_map.get(f.name, f.name),
                        raw_score=f.score_contribution,
                        weight=f.weight_pct / 100.0,
                        active_weight=f.weight_pct / 100.0,
                        weighted_contribution=f.score_contribution,
                        available=True,
                        provenance=None,
                    )
                    for f in factors
                ]
                fusion_rep = FusionResponse(
                    location=fused.location,
                    timestamp=fused.timestamp,
                    risk_score=float(risk_score),
                    risk_level=risk_level,
                    evidence_contributions=ev_contribs,
                    conflicts=[],
                    data_quality=DataQualityReport(
                        sources_present=len(active_factors),
                        evidence_completeness=fused.data_quality.completeness_pct / 100.0,
                        missing_sources=fused.data_quality.missing_features,
                        environmental_fields_present=len(active_factors),
                        quality_tier="FULL" if fused.data_quality.completeness_pct >= 80 else "DEGRADED",
                    ),
                    explanation=explanation,
                    operational_recommendation="",
                    model_version=cls.MODEL_VERSION,
                )
                alert_decision_service.evaluate_fusion(fusion_rep)
            except Exception:
                pass

        # Provenance summary block
        provenance = {
            "terrain": fused.terrain.provenance,
            "rainfall": fused.rainfall.provenance,
            "ground": fused.ground.provenance,
            "soil": fused.soil.provenance,
            "satellite": fused.satellite.provenance,
            "model": "DETERMINISTIC_WEIGHTED_PROTOTYPE",
            "model_version": cls.MODEL_VERSION,
        }

        return RiskAssessmentOutput(
            location=fused.location,
            timestamp=fused.timestamp,
            risk_score=risk_score,
            risk_level=risk_level,
            trend=trend,
            top_contributing_factors=factors[:3],
            data_quality=fused.data_quality,
            provenance=provenance,
            model_version=cls.MODEL_VERSION,
            explanation=explanation,
            fused_features=fused.model_dump(mode="json"),
        )
