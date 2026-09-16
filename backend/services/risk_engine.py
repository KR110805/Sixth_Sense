from typing import List, Tuple, Optional
from schemas.replay import (
    ReconstructedTelemetry,
    ContributingFactor,
    RiskAssessment,
)


def calculate_deterministic_risk(
    telemetry: ReconstructedTelemetry,
    prev_score: Optional[int] = None,
) -> RiskAssessment:
    """
    Deterministically computes a 0-100 Risk Score from multi-source environmental signals.
    
    Physics-informed model components:
    1. Rainfall Sub-Score (Max 35 pts): 1h intensity (15 pts) + 48h antecedent cumulative (20 pts)
    2. Hydrological Sub-Score (Max 25 pts): Soil moisture % (10 pts) + Pore water pressure (15 pts)
    3. Kinematics Sub-Score (Max 25 pts): Ground movement (12 pts) + Tilt (8 pts) + Vibration (5 pts)
    4. Remote Sensing & Terrain (Max 15 pts): InSAR creep velocity (10 pts) + Slope angle (5 pts)
    """
    # 1. Rainfall (0 - 35)
    s_rain_1h = min(15.0, (telemetry.rainfall_1h_mm / 40.0) * 15.0)
    s_rain_48h = min(20.0, (telemetry.rainfall_accum_48h_mm / 300.0) * 20.0)
    s_rain = s_rain_1h + s_rain_48h

    # 2. Hydrological (0 - 25)
    moist_excess = max(0.0, telemetry.soil_moisture_pct - 35.0)
    s_moist = min(10.0, (moist_excess / 50.0) * 10.0)
    pore_excess = max(0.0, telemetry.pore_pressure_kpa - 8.0)
    s_pore = min(15.0, (pore_excess / 27.0) * 15.0)
    s_soil = s_moist + s_pore

    # 3. Kinematics (0 - 25)
    s_movement = min(12.0, (telemetry.ground_movement_mm / 15.0) * 12.0)
    tilt_excess = max(0.0, telemetry.tilt_deg - 0.5)
    s_tilt = min(8.0, (tilt_excess / 10.0) * 8.0)
    s_vib = min(5.0, (telemetry.vibration_g / 0.4) * 5.0)
    s_kin = s_movement + s_tilt + s_vib

    # 4. Remote Sensing & Terrain (0 - 15)
    s_insar = min(10.0, (telemetry.insar_velocity_mm_yr / 35.0) * 10.0)
    slope_excess = max(0.0, telemetry.slope_angle_deg - 20.0)
    s_slope = min(5.0, (slope_excess / 30.0) * 5.0)
    s_remote = s_insar + s_slope

    raw_score = s_rain + s_soil + s_kin + s_remote
    risk_score = int(min(100, max(0, round(raw_score))))

    # Risk level categorization (Canonical: 0-20 LOW, 21-50 MODERATE, 51-75 HIGH, 76-100 CRITICAL)
    if risk_score > 75:
        risk_level = "CRITICAL"
    elif risk_score > 50:
        risk_level = "HIGH"
    elif risk_score > 20:
        risk_level = "MODERATE"
    else:
        risk_level = "LOW"

    # Trend derivation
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

    # Factor breakdowns
    factors: List[ContributingFactor] = []
    base_sum = max(1.0, raw_score)

    def factor_severity(val_ratio: float) -> str:
        if val_ratio >= 0.75:
            return "CRITICAL"
        if val_ratio >= 0.50:
            return "HIGH"
        if val_ratio >= 0.25:
            return "MODERATE"
        return "LOW"

    factors.append(
        ContributingFactor(
            factor_name="Precipitation & Antecedent Infiltration",
            score_contribution=round(s_rain, 1),
            weight_pct=round((s_rain / base_sum) * 100, 1),
            severity=factor_severity(s_rain / 35.0),
            description=f"48h Accum: {telemetry.rainfall_accum_48h_mm:.1f} mm, 1h Rate: {telemetry.rainfall_1h_mm:.1f} mm/hr",
        )
    )
    factors.append(
        ContributingFactor(
            factor_name="Subsurface Hydrology & Pore Pressure",
            score_contribution=round(s_soil, 1),
            weight_pct=round((s_soil / base_sum) * 100, 1),
            severity=factor_severity(s_soil / 25.0),
            description=f"Soil Moisture: {telemetry.soil_moisture_pct:.1f}%, Pore Pressure: {telemetry.pore_pressure_kpa:.1f} kPa",
        )
    )
    factors.append(
        ContributingFactor(
            factor_name="Geotechnical Kinematics & Tilt",
            score_contribution=round(s_kin, 1),
            weight_pct=round((s_kin / base_sum) * 100, 1),
            severity=factor_severity(s_kin / 25.0),
            description=f"Movement: {telemetry.ground_movement_mm:.1f} mm, Tilt: {telemetry.tilt_deg:.1f}°, Vib: {telemetry.vibration_g:.2f}g",
        )
    )
    factors.append(
        ContributingFactor(
            factor_name="Remote Sensing InSAR & Topography",
            score_contribution=round(s_remote, 1),
            weight_pct=round((s_remote / base_sum) * 100, 1),
            severity=factor_severity(s_remote / 15.0),
            description=f"InSAR Creep: {telemetry.insar_velocity_mm_yr:.1f} mm/yr, Slope: {telemetry.slope_angle_deg:.1f}°",
        )
    )

    # Sort factors by impact
    factors.sort(key=lambda f: f.score_contribution, reverse=True)

    summary = (
        f"Deterministic Multi-Source Risk Score {risk_score}/100 ({risk_level}). "
        f"Top driver: {factors[0].factor_name} ({factors[0].weight_pct}%)."
    )

    return RiskAssessment(
        risk_score=risk_score,
        risk_level=risk_level,
        trend=trend,
        contributing_factors=factors,
        confidence_pct=None,  # No validated confidence percentage is available for this risk index.
        summary=summary,
    )
