"""
SIH26001 - Response Planning & Safe Route Simulation API
Endpoints for multi-hazard routing, team dispatch optimization, crowd avoidance,
and what-if simulation scenarios.
"""

from fastapi import APIRouter, HTTPException, Query, status
from typing import List, Dict, Any, Optional

from schemas.response_planning import (
    SimulationRequest,
    SimulationResult,
    CandidateRoute,
    DispatchedTeam,
    DisasterType,
    SimulationMode,
)
from services.response_planning.scenario_engine import ScenarioEngine
from services.response_planning.team_assignment import PUNE_RESPONSE_FORCES


router = APIRouter(prefix="/simulation", tags=["Safe Route & Response Simulation"])


@router.post("/simulate", response_model=SimulationResult, summary="Execute Safe Route & Response Simulation")
async def execute_simulation(request: SimulationRequest):
    """
    Simulates optimal multi-hazard response routing, team assignments, crowd avoidance,
    response timeline, and grounded operational explanations.
    """
    try:
        result = ScenarioEngine.run_simulation(request)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Simulation execution error: {str(e)}",
        )


@router.post("/simulate-blockage", response_model=SimulationResult, summary="Simulate Primary Route Failure")
async def simulate_route_blockage(request: SimulationRequest):
    """
    Marks the primary route as blocked and immediately re-evaluates candidate routes,
    promoting the alternate corridor and recalculating team ETAs and operational directives.
    """
    blocked = list(set(request.blocked_route_ids + ["route-primary-lower-risk"]))
    req_updated = request.model_copy(update={"blocked_route_ids": blocked})
    return ScenarioEngine.run_simulation(req_updated)


@router.get("/scenarios", summary="List Pre-Configured Disaster Scenarios")
async def get_preset_scenarios():
    """
    Returns pre-configured disaster scenarios for quick operator demonstration (e.g. Bhor Landslide,
    Khadakwasla Flood, Kurkumbh Chemical, Alandi Crowd Emergency).
    """
    return [
        {
            "id": "pune-bhor-landslide",
            "title": "Bhor Taluka — Varandha Ghat Landslide & Slope Slump",
            "district": "pune",
            "disaster_type": "LANDSLIDE",
            "severity": "HIGH",
            "incident_id": "INC-PUN-001",
            "start_location": "Bhor Taluka Sub-District Hospital",
            "destination": "Bhor Government Polytechnic Relief Shelter",
            "description": "45mm tensile crest displacement verified at Km 35 along SH-65. Single-lane bottleneck with heavy rockfall hazard.",
            "mode": "EVACUATION",
        },
        {
            "id": "pune-khadakwasla-flood",
            "title": "Mutha Riverbed & Khadakwasla Dam Spillway Discharge",
            "district": "pune",
            "disaster_type": "FLOOD",
            "severity": "WARNING",
            "incident_id": "INC-PUN-002",
            "start_location": "Sinhagad Road Low-Lying Riverside Settlements",
            "destination": "Sinhagad Technical Institute Evacuation Complex",
            "description": "Dam discharge at 4,200 cusecs; low-lying causeways submerged along Sinhagad riverbed corridor.",
            "mode": "EVACUATION",
        },
        {
            "id": "pune-tamhini-slip",
            "title": "Mulshi Taluka — MH-SH-70 Tamhini Ghat Fog & Mudflow",
            "district": "pune",
            "disaster_type": "LANDSLIDE",
            "severity": "ADVISORY",
            "incident_id": "INC-PUN-004",
            "start_location": "Tamhini Village Health Post",
            "destination": "Paud Rural Community Shelter",
            "description": "Heavy mist (< 30m visibility) and loose mud runoff along mountain cuts.",
            "mode": "RESPONSE_TEAM",
        },
        {
            "id": "pune-alandi-crowd",
            "title": "Alandi Indrayani Riverfront — Pilgrimage Crowd Bottleneck",
            "district": "pune",
            "disaster_type": "CROWD_EMERGENCY",
            "severity": "HIGH",
            "incident_id": "CROWD-PUN-001",
            "start_location": "Alandi Indrayani Ghat Temple Perimeter",
            "destination": "Alandi Pilgrim Mandap Evacuation Center",
            "description": "Mass gathering density exceeds 3.8 persons/sqm; causeway bottlenecks restrict outbound flow.",
            "mode": "EVACUATION",
        },
    ]


@router.get("/teams", summary="List Available Response Forces in District")
async def get_available_teams(district_id: str = "pune"):
    """
    Returns registered response teams, personnel strengths, readiness statuses, and equipment profiles.
    """
    return PUNE_RESPONSE_FORCES
