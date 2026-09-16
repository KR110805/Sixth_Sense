"""
SIH26001 - Phase 4.3.2: RSF Landslide Failure Early-Warning Router

Exposes:
    POST /api/v1/ml/rsf-early-warning

Scientific Governance:
- Predicts dynamic pre-failure warning score (0-100) using rate-and-state friction (RSF) physical precursor model.
- Strictly separated from static susceptibility (POST /api/v1/ml/susceptibility).
- Preserves operational Risk Engine (backend/services/risk_engine.py) intact.
- Tagged with provenance: 'RECONSTRUCTED'.
"""

import logging
import sys
from pathlib import Path
from fastapi import APIRouter, HTTPException, status

REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

try:
    from schemas.rsf import RSFEarlyWarningRequest, RSFEarlyWarningResponse
except ImportError:
    try:
        from backend.schemas.rsf import RSFEarlyWarningRequest, RSFEarlyWarningResponse
    except ImportError:
        from ...schemas.rsf import RSFEarlyWarningRequest, RSFEarlyWarningResponse

try:
    from ml.rsf_predict import get_rsf_predictor, RSFEarlyWarningPredictor
except ImportError:
    from rsf_predict import get_rsf_predictor, RSFEarlyWarningPredictor

logger = logging.getLogger("rsf_early_warning_api")
router = APIRouter()


@router.post(
    "/rsf-early-warning",
    response_model=RSFEarlyWarningResponse,
    status_code=status.HTTP_200_OK,
    summary="Evaluate Dynamic Pre-Failure Early Warning via RSF Model",
    description=(
        "Evaluates real-time / reconstructed hydromechanical and kinematic precursors "
        "(pore water pressure, shear slip velocity, cumulative displacement, rainfall accumulation) "
        "using the supervised Random Forest early-warning model trained on physical Rate-and-State Friction (RSF) failure simulations. "
        "Outputs an early-warning score (0-100), alert tier, and top precursor factors. "
        "Note: Provenance is strictly 'RECONSTRUCTED'; the deterministic Risk Engine remains the primary operational baseline."
    ),
)
async def evaluate_rsf_early_warning(request: RSFEarlyWarningRequest):
    """
    Evaluates dynamic pre-failure warning score for the provided hydromechanical observation.
    """
    try:
        predictor = get_rsf_predictor()
        req_dict = request.model_dump()
        # Merge any additional features
        extra = req_dict.pop("additional_features", {}) or {}
        merged_obs = {**req_dict, **extra}

        result = predictor.predict(merged_obs)
        return RSFEarlyWarningResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except FileNotFoundError as e:
        logger.error(f"RSF model artifact error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"RSF model artifact not available: {str(e)}",
        )
    except Exception as e:
        logger.exception(f"Unexpected error in RSF early-warning evaluation: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal error processing RSF early warning: {str(e)}",
        )
