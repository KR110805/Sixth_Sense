from fastapi import APIRouter
from schemas.system import SystemStatusResponse
from services.system_service import get_system_status

router = APIRouter(prefix="/system", tags=["System Diagnostics"])


@router.get(
    "/status",
    response_model=SystemStatusResponse,
    summary="Consolidated System Status",
    description="Returns operational status for Core API, Database/PostGIS, Sensor Pipeline, and Risk Engine.",
)
async def system_status():
    """Retrieve consolidated health and phase status for all subsystems."""
    return await get_system_status()
