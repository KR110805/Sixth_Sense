"""
SIH26001 - Phase 4.5: Multi-Source Risk Fusion API Endpoint

POST /api/v1/risk/fusion

Fuses static susceptibility, RSF early-warning, and live environmental
signals into one explainable risk assessment.

Phase 5.2: Automatically evaluates the fused assessment through the AlertDecisionService
for threshold checking, deduplication, and MQTT alert dispatch.
"""

import logging
from fastapi import APIRouter, HTTPException
from schemas.risk_fusion import FusionInput, FusionResponse
from services.risk_fusion_service import compute_risk_fusion
from services.alert_decision_service import alert_decision_service

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post(
    "/fusion",
    response_model=FusionResponse,
    summary="Multi-Source Risk Fusion",
    description=(
        "Combines static landslide susceptibility, RSF dynamic early-warning, "
        "and live environmental sensor signals into one explainable fused risk "
        "assessment. All three sources are optional. Missing sources reduce "
        "evidence completeness, not the risk score."
    ),
    tags=["Risk Fusion"],
)
async def risk_fusion(payload: FusionInput) -> FusionResponse:
    """
    Compute fused multi-source risk assessment.

    Accepts any combination of:
    - Static ML susceptibility score [0, 1]
    - RSF early-warning score [0, 100]
    - Live environmental sensor readings

    Returns a 0-100 composite risk_score (NOT a probability).
    Evaluates alert thresholds and deduplication automatically.
    """
    try:
        result = compute_risk_fusion(payload)
        # Phase 5.2: Evaluate alert condition automatically ONLY when real evidence is present.
        # Minimal / what-if / zero-evidence client queries must never overwrite or resolve active alerts.
        if (
            result.data_quality
            and result.data_quality.sources_present > 0
            and result.data_quality.quality_tier != "MINIMAL"
        ):
            try:
                logger.info(
                    f"[RISK_FUSION_AUTO_EVAL] Triggering automatic alert evaluation for {result.location} "
                    f"(risk_score={result.risk_score:.1f}, level={result.risk_level})"
                )
                alert_decision_service.evaluate_fusion(result)
            except Exception as alert_err:
                logger.warning(f"Automatic alert evaluation error: {alert_err}")
        return result
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Risk fusion computation failed: {str(e)}",
        )
