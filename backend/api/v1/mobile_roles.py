"""
SIH26001 - Pune Multi-Role Mobile Disaster Response API Router
Exposes dedicated, role-specific endpoints for:
1. Citizen Mobile Dashboard (/api/v1/mobile/citizen/...)
2. Police Operational Dashboard (/api/v1/mobile/police/...)
3. Rescue Team Operations Dashboard (/api/v1/mobile/rescue/...)
"""

from fastapi import APIRouter, HTTPException, Header, status
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

from schemas.demo_protocol import (
    CitizenDashboardStatus,
    CitizenSafeRequest,
    CitizenSosRequest,
    CitizenSosOut,
    SafeLocationItem,
    PoliceOverviewOut,
    PoliceTaskOut,
    RescueOverviewOut,
    RescueMissionOut,
)
from services.demo_protocol_service import DemoProtocolService, PUNE_SAFE_LOCATIONS

router = APIRouter(prefix="/mobile", tags=["Pune Multi-Role Mobile Response"])


class TaskStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class MissionStatusUpdate(BaseModel):
    status: str
    extricated_count: Optional[int] = None
    notes: Optional[str] = None


# -------------------------------------------------------------
# 1. CITIZEN ROLE ENDPOINTS
# -------------------------------------------------------------

@router.get("/citizen/status", response_model=CitizenDashboardStatus, summary="Citizen Dashboard Status")
async def get_citizen_status(
    citizen_id: str = "DEMO-CITIZEN-01",
    x_demo_role: Optional[str] = Header(None),
):
    """
    Returns role-filtered disaster status for citizens:
    "What should I do?"
    Shows disaster alert, evacuation instructions, nearest shelter, and SOS status.
    """
    return DemoProtocolService.get_citizen_status(citizen_id=citizen_id)


@router.post("/citizen/safe", summary="Citizen Marks Safe ('I AM SAFE')")
async def citizen_mark_safe(
    request: CitizenSafeRequest,
    x_demo_role: Optional[str] = Header(None),
):
    """Citizen confirms safety without revealing sensitive responder data."""
    return DemoProtocolService.citizen_mark_safe(request)


@router.post("/citizen/sos", response_model=CitizenSosOut, status_code=status.HTTP_201_CREATED, summary="Citizen Triggers Emergency SOS ('I NEED HELP')")
async def citizen_trigger_sos(
    request: CitizenSosRequest,
    x_demo_role: Optional[str] = Header(None),
):
    """
    Submits civilian distress call with shared coordinates.
    Generates rescue mission and notifies central command.
    """
    return DemoProtocolService.citizen_submit_sos(request)


@router.get("/citizen/safe-locations", response_model=List[SafeLocationItem], summary="Nearest Relief Shelters & Assembly Points")
async def get_citizen_safe_locations(
    x_demo_role: Optional[str] = Header(None),
):
    """Returns verified safe assembly points and designated community shelters in Pune."""
    return [SafeLocationItem(**item) for item in PUNE_SAFE_LOCATIONS]


# -------------------------------------------------------------
# 2. POLICE ROLE ENDPOINTS
# -------------------------------------------------------------

@router.get("/police/overview", response_model=PoliceOverviewOut, summary="Police Operational Overview")
async def get_police_overview(
    x_demo_role: Optional[str] = Header(None),
):
    """
    Returns role-filtered overview for law enforcement & traffic police:
    "What should I control?"
    Shows crowd hotspots, road cordons, priority evacuation corridors, and assigned tasks.
    """
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Citizen role cannot access police operational data.",
        )
    return DemoProtocolService.get_police_overview()


@router.get("/police/tasks", response_model=List[PoliceTaskOut], summary="List Police Operational Tasks")
async def get_police_tasks(
    x_demo_role: Optional[str] = Header(None),
):
    """Returns active crowd-control and cordon management tasks assigned to police."""
    overview = DemoProtocolService.get_police_overview()
    return overview.active_tasks


@router.post("/police/tasks/{task_id}/acknowledge", response_model=PoliceTaskOut, summary="Police Acknowledges Task")
async def police_acknowledge_task(
    task_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Police field unit confirms task receipt and commences deployment."""
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    task = DemoProtocolService.police_acknowledge_task(task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Task {task_id} not found.")
    return task


@router.post("/police/tasks/{task_id}/complete", response_model=PoliceTaskOut, summary="Police Completes Task")
async def police_complete_task(
    task_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Police field unit marks task completed."""
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    task = DemoProtocolService.police_complete_task(task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Task {task_id} not found.")
    return task


# -------------------------------------------------------------
# 3. RESCUE TEAM ROLE ENDPOINTS
# -------------------------------------------------------------

@router.get("/rescue/overview", response_model=RescueOverviewOut, summary="Rescue Team Mission Overview")
async def get_rescue_overview(
    x_demo_role: Optional[str] = Header(None),
):
    """
    Returns role-filtered tactical mission overview for NDRF / SDRF / Fire rescue teams:
    "Whom do I rescue and how do I reach them?"
    Shows trapped victims, active SOS requests, tactical navigation routes, and shelter destinations.
    """
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Citizen role cannot access sensitive rescue mission coordinates.",
        )
    return DemoProtocolService.get_rescue_overview()


@router.get("/rescue/missions", response_model=List[RescueMissionOut], summary="List Rescue Missions")
async def get_rescue_missions(
    x_demo_role: Optional[str] = Header(None),
):
    """Returns active extrication and medical triage missions."""
    overview = DemoProtocolService.get_rescue_overview()
    return overview.active_missions


@router.get("/rescue/missions/{mission_id}", response_model=RescueMissionOut, summary="Get Rescue Mission Details")
async def get_rescue_mission_details(
    mission_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Returns detailed tactical navigation and victim count for a mission."""
    overview = DemoProtocolService.get_rescue_overview()
    m = next((m for m in overview.active_missions if m.id == mission_id or m.mission_code == mission_id), None)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")
    return m


@router.post("/rescue/missions/{mission_id}/accept", response_model=RescueMissionOut, summary="Rescue Team Accepts Mission")
async def rescue_accept_mission(
    mission_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Rescue unit accepts mission and marks status as RESPONDING / EN ROUTE."""
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    m = DemoProtocolService.rescue_accept_mission(mission_id)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")
    return m


@router.post("/rescue/missions/{mission_id}/arrived", response_model=RescueMissionOut, summary="Rescue Team Arrives On Site")
async def rescue_arrived(
    mission_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Rescue unit confirms on-site arrival at incident coordinates."""
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    m = DemoProtocolService.rescue_arrived(mission_id)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")
    return m


@router.post("/rescue/missions/{mission_id}/complete", response_model=RescueMissionOut, summary="Rescue Extrication Complete")
async def rescue_complete(
    mission_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Rescue unit completes victim extrication and marks incident resolved."""
    if x_demo_role and x_demo_role.upper() == "CITIZEN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    m = DemoProtocolService.rescue_complete(mission_id)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")
    return m


@router.get("/rescue/missions/{mission_id}/route", summary="Get Tactical Routing Geometry")
async def get_rescue_mission_route(
    mission_id: str,
    x_demo_role: Optional[str] = Header(None),
):
    """Returns candidate waypoints (Recommended Green Corridor, Alternate Bypass, Blocked Hazard Segment)."""
    overview = DemoProtocolService.get_rescue_overview()
    m = next((m for m in overview.active_missions if m.id == mission_id or m.mission_code == mission_id), None)
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")

    return {
        "mission_id": m.id,
        "mission_code": m.mission_code,
        "recommended_route": {
            "name": m.recommended_route_name,
            "status": "CLEAR",
            "waypoints": m.route_waypoints,
            "eta_minutes": m.eta_minutes,
        },
        "alternate_route": {
            "name": m.alternate_route_name,
            "status": "CLEAR_DETOUR",
            "waypoints": [
                [m.latitude + 0.025, m.longitude + 0.035],
                [m.latitude + 0.015, m.longitude + 0.018],
                [m.latitude, m.longitude],
            ],
            "eta_minutes": m.eta_minutes + 6,
        },
        "blocked_segments": [
            {
                "name": "Internal Karve Road Collapsed Section",
                "status": "BLOCKED",
                "coordinates": [m.latitude + 0.002, m.longitude + 0.001],
            }
        ],
    }


# Complementary role endpoints for frontend mobile client
@router.get("/citizen/active-alert", summary="Get Citizen Active Alert")
async def get_citizen_active_alert(district_id: str = "pune"):
    status_obj = DemoProtocolService.get_citizen_status()
    if not status_obj.active_disaster:
        return None
    return {
        "title": status_obj.active_disaster,
        "severity": status_obj.severity,
        "instructions": status_obj.evacuation_instructions,
        "incident_id": status_obj.incident_id,
        "provenance": status_obj.provenance,
    }


@router.get("/citizen/shelters", summary="Get Nearest Shelters")
async def get_citizen_shelters(lat: float = 18.5204, lon: float = 73.8567):
    return [
        {
            "id": s["id"],
            "name": s["name"],
            "address": s["address"],
            "latitude": s["latitude"],
            "longitude": s["longitude"],
            "capacity": s["capacity"],
            "occupied": s.get("occupied", int(s["capacity"] * 0.45)),
            "distance_km": round(((lat - s["latitude"]) ** 2 + (lon - s["longitude"]) ** 2) ** 0.5 * 111, 1),
            "amenities": s.get("amenities", ["Food", "Water", "Medical", "Power"]),
        }
        for s in PUNE_SAFE_LOCATIONS
    ]


@router.post("/police/tasks/{task_id}/status", response_model=PoliceTaskOut, summary="Update Police Task Status")
async def update_police_task_status(task_id: str, payload: TaskStatusUpdate):
    if payload.status.upper() == "IN_PROGRESS":
        task = DemoProtocolService.police_acknowledge_task(task_id)
    elif payload.status.upper() == "COMPLETED":
        task = DemoProtocolService.police_complete_task(task_id)
    else:
        task = DemoProtocolService.police_acknowledge_task(task_id)

    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Task {task_id} not found.")
    return task


@router.get("/police/crowd-hotspots", summary="Get Monitored Crowd Hotspots")
async def get_police_crowd_hotspots():
    overview = DemoProtocolService.get_police_overview()
    return overview.crowd_hotspots


@router.post("/rescue/missions/{mission_id}/status", response_model=RescueMissionOut, summary="Update Rescue Mission Status")
async def update_rescue_mission_status(mission_id: str, payload: MissionStatusUpdate):
    st = payload.status.upper()
    if st == "RESPONDING":
        m = DemoProtocolService.rescue_accept_mission(mission_id)
    elif st == "ARRIVED":
        m = DemoProtocolService.rescue_arrived(mission_id)
    elif st == "COMPLETED":
        m = DemoProtocolService.rescue_complete(mission_id, payload.extricated_count)
    else:
        m = DemoProtocolService.rescue_accept_mission(mission_id)

    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Mission {mission_id} not found.")
    return m


@router.get("/rescue/tactical-routes", summary="Get Tactical Ingress Routes")
async def get_rescue_tactical_routes(mission_id: Optional[str] = None):
    overview = DemoProtocolService.get_rescue_overview()
    if not overview.active_missions:
        return {
            "recommended": {"name": "Paud Road Green Corridor", "eta_minutes": 12, "status": "PASSABLE"},
            "alternate": {"name": "Warje Flyover Bypass", "eta_minutes": 19, "status": "SLOW"},
            "blocked": {"name": "Karve Road Metro Girder Collapse", "status": "IMPASSABLE"},
        }
    m = overview.active_missions[0]
    return {
        "mission_id": m.id,
        "recommended": {
            "name": m.recommended_route_name,
            "eta_minutes": m.eta_minutes,
            "status": "PASSABLE",
            "waypoints": m.route_waypoints,
        },
        "alternate": {
            "name": m.alternate_route_name,
            "eta_minutes": m.eta_minutes + 7,
            "status": "SLOW",
        },
        "blocked": {
            "name": "Karve Road Metro Girder Collapse Sector",
            "status": "IMPASSABLE",
        },
    }

