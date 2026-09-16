"""
SIH26001 - Phase 4.5: Multi-Source Risk Fusion Service

Transparent weighted evidence model that fuses:
  A) Static landslide susceptibility (ML)
  B) RSF dynamic early-warning (ML)
  C) Live environmental / sensor signals

Design invariants:
  - Missing sources reduce evidence completeness, NOT the risk score.
  - Active weights are normalized over present sources only.
  - Final output is 'risk_score' (0-100 composite index), never 'probability'.
  - risk_engine.py is NOT modified or called.
"""

from typing import Optional, List, Tuple
from datetime import datetime, timezone

from schemas.risk_fusion import (
    FusionInput,
    FusionResponse,
    EvidenceContribution,
    ConflictFlag,
    DataQualityReport,
    SusceptibilityInput,
    RSFEarlyWarningInput,
    EnvironmentalInput,
)


# ─── Configuration ───────────────────────────────────────────────

# Base weights (sum = 1.0 when all three are present)
WEIGHT_SUSCEPTIBILITY = 0.30   # Static vulnerability
WEIGHT_RSF = 0.40              # Dynamic pre-failure signal (highest priority)
WEIGHT_ENVIRONMENTAL = 0.30    # Live sensor conditions

# Conflict detection thresholds
CONFLICT_MODERATE_THRESHOLD = 30.0   # >30 points difference
CONFLICT_MAJOR_THRESHOLD = 50.0      # >50 points difference

MODEL_VERSION = "fusion-v1.0.0"


# ─── Environmental Sub-Score ─────────────────────────────────────

def _compute_environmental_score(env: EnvironmentalInput) -> Tuple[float, int]:
    """
    Compute an environmental danger score [0, 100] from available sensor readings.
    Returns (score, number_of_fields_used).

    Each field contributes proportionally to its max danger threshold.
    Only non-None fields participate; the score is the average of present contributions.
    """
    contributions: List[float] = []

    # Rainfall 1h: 0-50+ mm/h → 0-100
    if env.rainfall_1h_mm is not None:
        contributions.append(min(100.0, (env.rainfall_1h_mm / 50.0) * 100.0))

    # Rainfall 24h: 0-200+ mm → 0-100
    if env.rainfall_24h_mm is not None:
        contributions.append(min(100.0, (env.rainfall_24h_mm / 200.0) * 100.0))

    # Soil moisture: 35-85% → 0-100 (below 35% = 0 danger)
    if env.soil_moisture_pct is not None:
        excess = max(0.0, env.soil_moisture_pct - 35.0)
        contributions.append(min(100.0, (excess / 50.0) * 100.0))

    # Pore pressure: 8-35 kPa → 0-100 (below 8 = 0 danger)
    if env.pore_pressure_kpa is not None:
        excess = max(0.0, env.pore_pressure_kpa - 8.0)
        contributions.append(min(100.0, (excess / 27.0) * 100.0))

    # Ground movement: 0-15 mm → 0-100
    if env.ground_movement_mm is not None:
        contributions.append(min(100.0, (env.ground_movement_mm / 15.0) * 100.0))

    # Tilt: 0.5-10.5 deg → 0-100
    if env.tilt_deg is not None:
        excess = max(0.0, env.tilt_deg - 0.5)
        contributions.append(min(100.0, (excess / 10.0) * 100.0))

    # Vibration: 0-0.4 g → 0-100
    if env.vibration_g is not None:
        contributions.append(min(100.0, (env.vibration_g / 0.4) * 100.0))

    if not contributions:
        return 0.0, 0

    return sum(contributions) / len(contributions), len(contributions)


# ─── Conflict Detection ─────────────────────────────────────────

def _detect_conflicts(scores: dict) -> List[ConflictFlag]:
    """
    Detect inter-source contradictions where one source says 'safe'
    and another says 'danger'.
    """
    conflicts: List[ConflictFlag] = []
    present_sources = {k: v for k, v in scores.items() if v is not None}

    source_names = list(present_sources.keys())
    for i in range(len(source_names)):
        for j in range(i + 1, len(source_names)):
            name_a, name_b = source_names[i], source_names[j]
            score_a, score_b = present_sources[name_a], present_sources[name_b]
            diff = abs(score_a - score_b)

            if diff >= CONFLICT_MAJOR_THRESHOLD:
                higher = name_a if score_a > score_b else name_b
                lower = name_b if score_a > score_b else name_a
                conflicts.append(ConflictFlag(
                    pair=f"{name_a} vs {name_b}",
                    severity="MAJOR",
                    description=(
                        f"MAJOR conflict: {higher} scores {max(score_a, score_b):.1f} "
                        f"while {lower} scores {min(score_a, score_b):.1f} "
                        f"(Δ = {diff:.1f}). Investigate data consistency."
                    ),
                ))
            elif diff >= CONFLICT_MODERATE_THRESHOLD:
                conflicts.append(ConflictFlag(
                    pair=f"{name_a} vs {name_b}",
                    severity="MODERATE",
                    description=(
                        f"MODERATE divergence between {name_a} ({score_a:.1f}) "
                        f"and {name_b} ({score_b:.1f}) (Δ = {diff:.1f})."
                    ),
                ))

    return conflicts


# ─── Risk Level Classification ───────────────────────────────────

def _classify_risk_level(score: float) -> str:
    """Classify risk score into operational alert tiers based on canonical SIH26001 thresholds."""
    if score > 75.0:
        return "CRITICAL"
    elif score > 50.0:
        return "HIGH"
    elif score > 20.0:
        return "MODERATE"
    else:
        return "LOW"


def _operational_recommendation(risk_level: str, quality_tier: str) -> str:
    """Generate action recommendation based on risk level and data quality."""
    recs = {
        "CRITICAL": "IMMEDIATE ACTION: Activate emergency protocols. Evacuate high-risk zones. Deploy field teams for ground-truth verification.",
        "HIGH": "HEIGHTENED ALERT: Increase monitoring frequency. Prepare evacuation routes. Notify local authorities and communities.",
        "MODERATE": "ACTIVE MONITORING: Continue standard sensor monitoring. Review trends over next 6-12 hours. Pre-position response resources.",
        "LOW": "ROUTINE: Standard monitoring schedule. No immediate action required.",
    }
    base_rec = recs.get(risk_level, recs["LOW"])

    if quality_tier == "MINIMAL":
        base_rec += " ⚠️ WARNING: Assessment based on minimal evidence. Urgently deploy additional sensors or data sources."
    elif quality_tier == "DEGRADED":
        base_rec += " Note: Assessment uses partial evidence. Seek additional data sources to improve confidence."

    return base_rec


# ─── Main Fusion Function ────────────────────────────────────────

def compute_risk_fusion(input_data: FusionInput) -> FusionResponse:
    """
    Fuse multi-source evidence into a single explainable risk assessment.

    Algorithm:
    1. Normalize each source score to [0, 100].
    2. Compute active weights by dividing each present source's base weight
       by the sum of present base weights.
    3. Final risk_score = Σ (active_weight_i × normalized_score_i).
    4. Missing sources reduce evidence completeness, NOT the score.
    """
    timestamp = input_data.timestamp or datetime.now(timezone.utc)

    # ── Normalize each source to [0, 100] ──
    susc_score: Optional[float] = None
    rsf_score: Optional[float] = None
    env_score: Optional[float] = None
    env_fields_present = 0

    if input_data.susceptibility is not None:
        # susceptibility_score is [0, 1] → scale to [0, 100]
        susc_score = input_data.susceptibility.susceptibility_score * 100.0

    if input_data.rsf_early_warning is not None:
        # warning_score is already [0, 100]
        rsf_score = input_data.rsf_early_warning.warning_score

    if input_data.environmental is not None:
        env_score, env_fields_present = _compute_environmental_score(input_data.environmental)
        # If no environmental fields were actually filled, treat as absent
        if env_fields_present == 0:
            env_score = None

    # ── Compute active weights ──
    sources = [
        ("susceptibility", susc_score, WEIGHT_SUSCEPTIBILITY),
        ("rsf_early_warning", rsf_score, WEIGHT_RSF),
        ("environmental", env_score, WEIGHT_ENVIRONMENTAL),
    ]

    active_sum = sum(w for _, s, w in sources if s is not None)

    # Handle edge case: NO sources at all
    if active_sum == 0.0:
        evidence_contributions = []
        for name, score, base_w in sources:
            evidence_contributions.append(EvidenceContribution(
                source=name,
                raw_score=0.0,
                weight=base_w,
                active_weight=0.0,
                weighted_contribution=0.0,
                available=False,
                provenance=None,
            ))
        return FusionResponse(
            location=input_data.location,
            timestamp=timestamp,
            risk_score=0.0,
            risk_level="LOW",
            evidence_contributions=evidence_contributions,
            conflicts=[],
            data_quality=DataQualityReport(
                sources_present=0,
                evidence_completeness=0.0,
                missing_sources=["susceptibility", "rsf_early_warning", "environmental"],
                environmental_fields_present=0,
                quality_tier="MINIMAL",
            ),
            explanation="No evidence sources provided. Unable to assess risk. Deploy sensors and gather data.",
            operational_recommendation=_operational_recommendation("LOW", "MINIMAL"),
            model_version=MODEL_VERSION,
        )

    # ── Compute weighted fusion ──
    risk_score = 0.0
    evidence_contributions: List[EvidenceContribution] = []
    sources_present = 0
    missing_sources: List[str] = []

    for name, score, base_w in sources:
        if score is not None:
            active_w = base_w / active_sum
            contribution = active_w * score
            risk_score += contribution
            sources_present += 1

            provenance = None
            if name == "rsf_early_warning" and input_data.rsf_early_warning:
                provenance = input_data.rsf_early_warning.provenance

            evidence_contributions.append(EvidenceContribution(
                source=name,
                raw_score=round(score, 2),
                weight=base_w,
                active_weight=round(active_w, 4),
                weighted_contribution=round(contribution, 2),
                available=True,
                provenance=provenance,
            ))
        else:
            missing_sources.append(name)
            evidence_contributions.append(EvidenceContribution(
                source=name,
                raw_score=0.0,
                weight=base_w,
                active_weight=0.0,
                weighted_contribution=0.0,
                available=False,
                provenance=None,
            ))

    risk_score = round(min(100.0, max(0.0, risk_score)), 2)
    risk_level = _classify_risk_level(risk_score)

    # ── Conflict detection ──
    score_map = {"susceptibility": susc_score, "rsf_early_warning": rsf_score, "environmental": env_score}
    conflicts = _detect_conflicts(score_map)

    # ── Data quality assessment ──
    evidence_completeness = sources_present / 3.0
    if sources_present == 3:
        quality_tier = "FULL"
    elif sources_present >= 1:
        quality_tier = "DEGRADED"
    else:
        quality_tier = "MINIMAL"

    data_quality = DataQualityReport(
        sources_present=sources_present,
        evidence_completeness=round(evidence_completeness, 4),
        missing_sources=missing_sources,
        environmental_fields_present=env_fields_present,
        quality_tier=quality_tier,
    )

    # ── Explanation ──
    active_parts = [ec for ec in evidence_contributions if ec.available]
    active_parts.sort(key=lambda x: x.weighted_contribution, reverse=True)
    driver_desc = ", ".join(
        f"{ec.source} ({ec.weighted_contribution:.1f} pts)"
        for ec in active_parts
    )
    explanation = (
        f"Fused risk score {risk_score:.1f}/100 ({risk_level}) for {input_data.location}. "
        f"Based on {sources_present}/3 evidence sources. "
        f"Contributions: {driver_desc}."
    )
    if missing_sources:
        explanation += f" Missing: {', '.join(missing_sources)}."
    if conflicts:
        explanation += f" {len(conflicts)} conflict(s) detected between sources."

    return FusionResponse(
        location=input_data.location,
        timestamp=timestamp,
        risk_score=risk_score,
        risk_level=risk_level,
        evidence_contributions=evidence_contributions,
        conflicts=conflicts,
        data_quality=data_quality,
        explanation=explanation,
        operational_recommendation=_operational_recommendation(risk_level, quality_tier),
        model_version=MODEL_VERSION,
    )
