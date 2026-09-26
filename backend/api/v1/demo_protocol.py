"""
SIH26001 - Demo Protocol & Disaster Simulation Controller API Router
Endpoints:
    GET  /api/v1/demo/presets
    GET  /api/v1/demo/scenarios/active
    POST /api/v1/demo/scenarios
    POST /api/v1/demo/scenarios/start
    POST /api/v1/demo/scenarios/pause
    POST /api/v1/demo/scenarios/resume
    POST /api/v1/demo/scenarios/reset
    GET  /api/v1/demo/scenarios/timeline
    GET  /api/v1/demo/scenarios/{scenario_id}/timeline
"""

from fastapi import APIRouter, HTTPException, status
from typing import List, Dict, Any, Optional

from schemas.demo_protocol import (
    DemoScenarioConfig,
    DemoScenarioOut,
    TimelineOut,
)
from services.demo_protocol_service import DemoProtocolService

router = APIRouter(prefix="/demo", tags=["Demo Protocol & Disaster Simulation"])


@router.get("/presets", summary="Get Pre-configured Pune Disaster Scenarios")
async def get_demo_presets() -> List[Dict[str, Any]]:
    """Returns pre-configured Pune demonstration scenarios (Earthquake, Flood, Landslide, Cloudburst)."""
    return DemoProtocolService.get_presets()


@router.get("/scenarios/active", summary="Get Active Demonstration Scenario")
async def get_active_scenario() -> Optional[DemoScenarioOut]:
    """Returns currently running demonstration scenario, or null if none active."""
    return DemoProtocolService.get_active_scenario()


@router.post("/scenarios", response_model=DemoScenarioOut, status_code=status.HTTP_201_CREATED, summary="Create and Start Demo Scenario")
async def create_demo_scenario(config: DemoScenarioConfig):
    """Initializes and activates a new demonstration scenario transaction."""
    try:
        scenario = DemoProtocolService.start_scenario(config)
        return scenario
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to start demo protocol: {str(e)}",
        )


@router.post("/scenarios/start", response_model=DemoScenarioOut, summary="Start Demo Scenario")
async def start_demo_scenario(config: DemoScenarioConfig):
    """Alias for POST /scenarios."""
    return DemoProtocolService.start_scenario(config)


@router.post("/scenarios/pause", summary="Pause Active Scenario")
async def pause_demo_scenario():
    """Pauses active scenario timeline."""
    scenario = DemoProtocolService.pause_scenario()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active running scenario to pause.",
        )
    return scenario


@router.post("/scenarios/resume", summary="Resume Paused Scenario")
async def resume_demo_scenario():
    """Resumes paused scenario timeline."""
    scenario = DemoProtocolService.resume_scenario()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No paused scenario to resume.",
        )
    return scenario


@router.post("/scenarios/reset", summary="Reset Demo Scenario")
async def reset_demo_scenario():
    """Completely resets demonstration scenario state and clears demo incidents."""
    return DemoProtocolService.reset_scenario()


@router.get("/scenarios/timeline", response_model=TimelineOut, summary="Get Protocol Event Stream Timeline")
async def get_protocol_timeline():
    """Returns chronologically ordered protocol event timeline."""
    return DemoProtocolService.get_timeline()


@router.get("/scenarios/{scenario_id}/timeline", response_model=TimelineOut, summary="Get Scenario Specific Timeline")
async def get_scenario_timeline(scenario_id: str):
    """Returns event timeline for specified scenario."""
    return DemoProtocolService.get_timeline()


# Direct route aliases for frontend client compatibility
@router.post("/start", response_model=DemoScenarioOut, summary="Start Demo Scenario (Alias)")
async def start_demo_scenario_alias(config: DemoScenarioConfig):
    return DemoProtocolService.start_scenario(config)


@router.post("/pause", summary="Pause Demo Scenario (Alias)")
async def pause_demo_scenario_alias():
    return await pause_demo_scenario()


@router.post("/resume", summary="Resume Demo Scenario (Alias)")
async def resume_demo_scenario_alias():
    return await resume_demo_scenario()


@router.post("/reset", summary="Reset Demo Scenario (Alias)")
async def reset_demo_scenario_alias():
    return DemoProtocolService.reset_scenario()


@router.get("/scenario/active", response_model=Optional[DemoScenarioOut], summary="Get Active Scenario (Alias)")
async def get_active_scenario_alias():
    return DemoProtocolService.get_active_scenario()


@router.get("/events", response_model=TimelineOut, summary="Get Protocol Events (Alias)")
async def get_events_alias(limit: int = 30):
    return DemoProtocolService.get_timeline()

