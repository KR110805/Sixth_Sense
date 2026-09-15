"""
SIH26001 - Phase 4.3: Machine Learning Landslide Susceptibility Router

Exposes:
    POST /api/v1/ml/susceptibility

Scientific Governance:
- Computes ML susceptibility score using audited 33 slope unit covariates.
- The existing deterministic Risk Engine remains the operational risk-score source of truth.
"""

from fastapi import APIRouter, HTTPException, status
import logging

try:
    from schemas.ml import MLSusceptibilityRequest, MLSusceptibilityResponse
except ImportError:
    try:
        from backend.schemas.ml import MLSusceptibilityRequest, MLSusceptibilityResponse
    except ImportError:
        from ...schemas.ml import MLSusceptibilityRequest, MLSusceptibilityResponse

try:
    from ml.predict import get_predictor, LandslideSusceptibilityPredictor
except ImportError:
    import sys
    from pathlib import Path
    REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent
    if str(REPO_ROOT) not in sys.path:
        sys.path.insert(0, str(REPO_ROOT))
    from ml.predict import get_predictor, LandslideSusceptibilityPredictor

logger = logging.getLogger("ml_susceptibility_api")
router = APIRouter()


@router.post(
    "/susceptibility",
    response_model=MLSusceptibilityResponse,
    status_code=status.HTTP_200_OK,
    summary="Compute Landslide Susceptibility via Supervised ML",
    description=(
        "Evaluates slope unit terrain, environmental, lithological, and landcover features "
        "using the supervised Random Forest model trained on the audited India_dataset.gpkg. "
        "Strictly rejects data leakage features (fid, ID, SI, lsd, geom). "
        "Note: This endpoint returns an ML susceptibility score based on historical static covariates; "
        "the deterministic Risk Engine remains the operational real-time warning authority."
    ),
)
async def compute_ml_susceptibility(request: MLSusceptibilityRequest):
    """
    Infers landslide susceptibility score for the given 33 slope unit features.
    """
    try:
        predictor = get_predictor()
        input_dict = request.model_dump()
        result = predictor.predict(input_dict)
        return MLSusceptibilityResponse(**result)
    except ValueError as e:
        logger.warning(f"Validation error in ML susceptibility inference: {e}")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(e),
        )
    except FileNotFoundError as e:
        logger.error(f"Model or schema file missing: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML susceptibility model is currently unavailable or uninitialized.",
        )
    except Exception as e:
        logger.exception(f"Unexpected error during ML susceptibility prediction: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal inference failure: {str(e)}",
        )
