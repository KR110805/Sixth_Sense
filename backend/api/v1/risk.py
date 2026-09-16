"""
SIH26001 - Phase 4.2: Risk Intelligence API Router
Exposes deterministic, explainable risk assessments, factor breakdowns,
and counterfactual what-if simulation endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
from datetime import datetime, timezone

try:
    from db.session import get_db
    from models.risk_assessment import RiskAssessmentModel
    from schemas.risk import (
        RiskAssessmentResponse,
        LatestRiskSummaryResponse,
        RiskExplanationResponse,
        WhatIfScenarioRequest,
        WhatIfScenarioResponse,
    )
    from services.risk.feature_fusion import feature_fusion_engine
    from services.risk.risk_model import RiskModelEngine
    from services.risk.risk_explainer import RiskExplainer
    from services.risk.types import WhatIfScenarioInput
except ImportError:
    try:
        from backend.db.session import get_db
        from backend.models.risk_assessment import RiskAssessmentModel
        from backend.schemas.risk import (
            RiskAssessmentResponse,
            LatestRiskSummaryResponse,
            RiskExplanationResponse,
            WhatIfScenarioRequest,
            WhatIfScenarioResponse,
        )
        from backend.services.risk.feature_fusion import feature_fusion_engine
        from backend.services.risk.risk_model import RiskModelEngine
        from backend.services.risk.risk_explainer import RiskExplainer
        from backend.services.risk.types import WhatIfScenarioInput
    except ImportError:
        from ...db.session import get_db
        from ...models.risk_assessment import RiskAssessmentModel
        from ...schemas.risk import (
            RiskAssessmentResponse,
            LatestRiskSummaryResponse,
            RiskExplanationResponse,
            WhatIfScenarioRequest,
            WhatIfScenarioResponse,
        )
        from ...services.risk.feature_fusion import feature_fusion_engine
        from ...services.risk.risk_model import RiskModelEngine
        from ...services.risk.risk_explainer import RiskExplainer
        from ...services.risk.types import WhatIfScenarioInput

router = APIRouter()

PILOT_KEYS = ["guwahati", "shillong", "tawang"]


PILOT_COORDS = {
    "guwahati": (26.1445, 91.7362),
    "shillong": (25.5788, 91.8933),
    "tawang": (27.5861, 91.8694),
}


async def _persist_assessment(assessment, db: AsyncSession):
    try:
        coordinates = PILOT_COORDS.get(assessment.location.lower())
        if coordinates is None:
            # This API persists only registered pilot locations; do not invent a
            # geographic point for an unknown assessment.
            return
        lat, lon = coordinates
        geom_wkt = f"SRID=4326;POINT({lon} {lat})"
        factors_json = [f.model_dump() for f in assessment.top_contributing_factors]
        features_json = assessment.fused_features or {}

        record = RiskAssessmentModel(
            timestamp=assessment.timestamp,
            location_name=assessment.location.lower(),
            location=geom_wkt,
            risk_score=assessment.risk_score,
            risk_level=assessment.risk_level,
            trend=assessment.trend,
            assessment_quality=assessment.data_quality.overall_status,
            data_completeness=assessment.data_quality.completeness_pct,
            top_contributing_factors=factors_json,
            fused_features=features_json,
            provenance=assessment.provenance,
            model_version=assessment.model_version,
            explanation=assessment.explanation,
        )
        db.add(record)
        await db.commit()
    except Exception:
        await db.rollback()


@router.get("/latest", response_model=LatestRiskSummaryResponse, summary="Get latest risk assessment for all pilot locations")
async def get_latest_risk_summary(db: AsyncSession = Depends(get_db)):
    """
    Computes and returns the latest multi-source risk assessment across Guwahati, Shillong, and Tawang.
    """
    results: List[RiskAssessmentResponse] = []

    for loc in PILOT_KEYS:
        try:
            fused = await feature_fusion_engine.fuse_features_for_location(loc, db)
            assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=True)
            await _persist_assessment(assessment, db)
            results.append(assessment)
        except Exception:
            pass

    return LatestRiskSummaryResponse(
        generated_at=datetime.now(timezone.utc),
        locations=results,
    )


@router.get("/{location}", response_model=RiskAssessmentResponse, summary="Get real-time risk assessment for a specific location")
async def get_location_risk(location: str, db: AsyncSession = Depends(get_db)):
    """
    Evaluates real-time multi-source landslide risk for a specified pilot site (guwahati, shillong, tawang).
    """
    loc_key = location.lower().strip()
    if loc_key not in PILOT_KEYS:
        raise HTTPException(
            status_code=404,
            detail=f"Pilot location '{location}' not found. Supported: {PILOT_KEYS}"
        )

    fused = await feature_fusion_engine.fuse_features_for_location(loc_key, db)
    assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=True)
    await _persist_assessment(assessment, db)
    return assessment


@router.get("/{location}/explanation", response_model=RiskExplanationResponse, summary="Get explainable factor breakdown")
async def get_location_risk_explanation(location: str, db: AsyncSession = Depends(get_db)):
    """
    Returns an auditable, deterministic narrative breakdown of contributing factors,
    missing data impacts, and operational recommendations without LLM hallucinations.
    """
    loc_key = location.lower().strip()
    if loc_key not in PILOT_KEYS:
        raise HTTPException(
            status_code=404,
            detail=f"Pilot location '{location}' not found. Supported: {PILOT_KEYS}"
        )

    fused = await feature_fusion_engine.fuse_features_for_location(loc_key, db)
    assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
    explanation_dict = RiskExplainer.generate_detailed_explanation(assessment)
    return RiskExplanationResponse(**explanation_dict)


@router.get("/{location}/timeseries", response_model=List[RiskAssessmentResponse], summary="Get historical risk assessments timeseries")
async def get_location_risk_timeseries(
    location: str,
    limit: int = Query(50, ge=1, le=200, description="Max historical risk frames to return"),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieves recorded historical risk assessments for a given pilot location.
    """
    loc_key = location.lower().strip()
    if loc_key not in PILOT_KEYS:
        raise HTTPException(
            status_code=404,
            detail=f"Pilot location '{location}' not found. Supported: {PILOT_KEYS}"
        )

    stmt = (
        select(RiskAssessmentModel)
        .where(RiskAssessmentModel.location_name == loc_key)
        .order_by(desc(RiskAssessmentModel.timestamp))
        .limit(limit)
    )
    res = await db.execute(stmt)
    records = res.scalars().all()

    if not records:
        # Generate current assessment as first frame
        fused = await feature_fusion_engine.fuse_features_for_location(loc_key, db)
        curr = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
        return [curr]

    results = []
    for r in records:
        results.append(
            RiskAssessmentResponse(
                location=r.location_name,
                timestamp=r.timestamp,
                risk_score=r.risk_score,
                risk_level=r.risk_level,
                trend=r.trend,
                top_contributing_factors=r.top_contributing_factors,
                data_quality=r.data_quality,
                provenance=r.provenance,
                model_version=r.model_version,
                explanation=r.explanation,
                fused_features=r.fused_features,
            )
        )
    return results


@router.post("/what-if", response_model=WhatIfScenarioResponse, summary="Simulate counterfactual what-if scenario")
async def simulate_what_if_scenario(
    request: WhatIfScenarioRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Counterfactual scenario engine: Applies simulated multipliers to rainfall,
    ground displacement, or slope without altering live database records.
    Explicitly badged as COUNTERFACTUAL / SCENARIO.
    """
    loc_key = request.location.lower().strip()
    if loc_key not in PILOT_KEYS:
        raise HTTPException(
            status_code=404,
            detail=f"Pilot location '{request.location}' not found. Supported: {PILOT_KEYS}"
        )

    scenario_input = WhatIfScenarioInput(
        location=loc_key,
        rainfall_multiplier=request.rainfall_multiplier,
        ground_movement_multiplier=request.ground_movement_multiplier,
        slope_delta_deg=request.slope_delta_deg,
    )

    output = await feature_fusion_engine.evaluate_what_if_scenario(scenario_input, db)
    return WhatIfScenarioResponse(
        location=output.location,
        baseline_score=output.baseline_score,
        baseline_level=output.baseline_level,
        scenario_score=output.scenario_score,
        scenario_level=output.scenario_level,
        delta_score=output.delta_score,
        changed_factors=output.changed_factors,
        is_scenario=True,
        label=output.label,
        scenario_explanation=output.scenario_explanation,
    )
