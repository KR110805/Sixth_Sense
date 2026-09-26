"""
SIH26001 - Maharashtra Disaster Intelligence & Operations Center: API Router
Endpoints for 36 Districts, Divisions, Incidents, Field Ground-Truth Reports,
Government Data Sources, Weather, and Hydrology.
"""

from fastapi import APIRouter, HTTPException, Query, status
from typing import List, Optional
from datetime import datetime, timezone

try:
    from schemas.maharashtra import (
        DistrictOut,
        DivisionOut,
        IncidentOut,
        IncidentCreate,
        IncidentUpdate,
        FieldReportOut,
        FieldReportCreate,
        DataSourceOut,
        WeatherObservationOut,
        HydrologySummaryOut,
        DistrictRiskSummaryOut,
        StateRiskOverviewOut,
        TalukaOut,
        DistrictOverviewOut,
        IncidentVerifyRequest,
        IncidentEscalateRequest,
    )
    from services.maharashtra_service import MaharashtraService
    from services.maharashtra_risk_service import MaharashtraRiskService
except ImportError:
    from backend.schemas.maharashtra import (
        DistrictOut,
        DivisionOut,
        IncidentOut,
        IncidentCreate,
        IncidentUpdate,
        FieldReportOut,
        FieldReportCreate,
        DataSourceOut,
        WeatherObservationOut,
        HydrologySummaryOut,
        DistrictRiskSummaryOut,
        StateRiskOverviewOut,
        TalukaOut,
        DistrictOverviewOut,
        IncidentVerifyRequest,
        IncidentEscalateRequest,
    )
    from backend.services.maharashtra_service import MaharashtraService
    from backend.services.maharashtra_risk_service import MaharashtraRiskService

router = APIRouter()



@router.get("/districts", response_model=List[DistrictOut], summary="List all 36 Maharashtra Districts")
async def get_districts(
    division_id: Optional[str] = Query(None, description="Filter by administrative division (e.g., konkan, pune, nagpur)")
):
    """
    Returns authentic administrative and vulnerability profiles for Maharashtra's 36 districts.
    """
    return MaharashtraService.get_districts(division_id=division_id)


@router.get("/districts/{district_id}", response_model=DistrictOut, summary="Get District Profile")
async def get_district(district_id: str):
    """
    Retrieves full disaster readiness and vulnerability profile for a single district.
    """
    district = MaharashtraService.get_district_by_id(district_id)
    if not district:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"District '{district_id}' not found in Maharashtra administrative directory."
        )
    return district


@router.get("/districts/{district_id}/overview", response_model=DistrictOverviewOut, summary="Consolidated District DEOC Overview")
async def get_district_overview(district_id: str):
    """
    Returns consolidated multi-hazard risk, talukas, weather, and incident metrics for district administration.
    """
    overview = MaharashtraService.get_district_overview(district_id)
    if not overview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"District '{district_id}' not found."
        )
    return overview


@router.get("/districts/{district_id}/talukas", response_model=List[TalukaOut], summary="List District Administrative Talukas")
async def get_district_talukas(district_id: str):
    """
    Returns all administrative talukas in the district with risk scores, populations, and hazards.
    """
    return MaharashtraService.get_talukas(district_id)


@router.get("/divisions", response_model=List[DivisionOut], summary="List 6 Administrative Divisions")
async def get_divisions():
    """
    Returns the 6 administrative divisions of Maharashtra with assigned district clusters.
    """
    return MaharashtraService.get_divisions()


@router.get("/incidents", response_model=List[IncidentOut], summary="Operational Incident Queue")
async def get_incidents(
    district_id: Optional[str] = Query(None, description="Filter by district"),
    stage: Optional[str] = Query(None, description="Filter by stage (REPORTED, VERIFYING, CONFIRMED, RESPONDING, RESOLVED)"),
    severity: Optional[str] = Query(None, description="Filter by severity (LOW, MODERATE, HIGH, CRITICAL)"),
):
    """
    Returns active disaster incidents tracking across the 5-stage response lifecycle.
    """
    return MaharashtraService.get_incidents(district_id=district_id, stage=stage, severity=severity)


@router.post("/incidents", response_model=IncidentOut, status_code=status.HTTP_201_CREATED, summary="Report New Incident")
async def create_incident(payload: IncidentCreate):
    """
    Registers a new incoming incident report from citizens, sensors, or field units.
    """
    district = MaharashtraService.get_district_by_id(payload.district_id)
    if not district:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"District '{payload.district_id}' does not exist."
        )
    return MaharashtraService.create_incident(payload)


@router.patch("/incidents/{incident_id}/stage", response_model=IncidentOut, summary="Transition Incident Stage")
async def update_incident_stage(
    incident_id: str,
    stage: str = Query(..., description="Target stage: REPORTED, VERIFYING, CONFIRMED, RESPONDING, RESOLVED"),
    notes: Optional[str] = Query(None, description="Operational log note for this transition"),
):
    """
    Advances or transitions an operational incident through the verification and response stages.
    """
    try:
        updated = MaharashtraService.update_incident_stage(incident_id, stage=stage, notes=notes)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Incident '{incident_id}' not found."
            )
        return updated
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/incidents/{incident_id}/verify", response_model=IncidentOut, summary="Verify or Dismiss Incident")
async def verify_incident(
    incident_id: str,
    payload: Optional[IncidentVerifyRequest] = None,
    verification_status: Optional[str] = Query(None, description="Target status: VERIFIED or DISMISSED"),
    officer_name: Optional[str] = Query(None, description="Verifying officer name"),
    notes: Optional[str] = Query(None, description="Verification evidence or rationale"),
):
    """
    District local authority verification gate: marks an incoming report as officially VERIFIED or DISMISSED.
    """
    from services.incident_service import IncidentLifecycleService
    status_val = (payload.verification_status if payload and payload.verification_status else verification_status)
    if not status_val:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="verification_status is required")
    officer = ((payload.verified_by or payload.officer_name) if payload else officer_name)
    note_val = (payload.notes if payload and payload.notes is not None else notes)
    try:
        updated = IncidentLifecycleService.verify_incident(
            incident_id=incident_id,
            verification_status=status_val,
            officer_name=officer,
            notes=note_val,
        )
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Incident '{incident_id}' not found."
            )
        return updated
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/incidents/{incident_id}/escalate", response_model=IncidentOut, summary="Escalate Incident to State Command Center")
async def escalate_incident(
    incident_id: str,
    payload: Optional[IncidentEscalateRequest] = None,
    reason: Optional[str] = Query(None, description="Operational reason for escalation to State SEOC"),
    officer_name: Optional[str] = Query(None, description="Escalating authority name"),
):
    """
    Escalates a district incident to Maharashtra State Emergency Operations Center for state-level resource mobilization.
    """
    from services.incident_service import IncidentLifecycleService
    reason_val = (payload.reason if payload and payload.reason else reason)
    if not reason_val:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="reason is required for escalation")
    officer = ((payload.escalated_by or payload.officer_name) if payload else officer_name)
    updated = IncidentLifecycleService.escalate_to_state(
        incident_id=incident_id,
        escalation_reason=reason_val,
        officer_name=officer,
    )
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Incident '{incident_id}' not found."
        )
    return updated



@router.get("/incidents/{incident_id}/field-reports", response_model=List[FieldReportOut], summary="Incident Field Reports")
async def get_incident_field_reports(incident_id: str):
    """
    Retrieves all ground verification reports logged by officers for a given incident.
    """
    from services.incident_service import IncidentLifecycleService
    return IncidentLifecycleService.get_field_reports(incident_id)


@router.post("/incidents/{incident_id}/field-reports", response_model=FieldReportOut, status_code=status.HTTP_201_CREATED, summary="Submit Ground Field Report")
async def add_field_report(incident_id: str, payload: FieldReportCreate):
    """
    Attaches a ground-truth observation, photos, or situational report to an active incident.
    """
    from services.incident_service import IncidentLifecycleService
    return IncidentLifecycleService.add_field_report(incident_id, payload)



@router.get("/sources", response_model=List[DataSourceOut], summary="Government Agency Data Feed Health")
async def get_data_sources():
    """
    Returns live ingestion and latency status for IMD, CWC, WRD, SACHET, INCOIS, and GSDA.
    """
    return MaharashtraService.get_data_sources()


@router.get("/weather/{district_id}", response_model=WeatherObservationOut, summary="District Weather Telemetry")
async def get_district_weather(district_id: str):
    """
    Returns authentic weather and precipitation telemetry for a given district.
    """
    district = MaharashtraService.get_district_by_id(district_id)
    if not district:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"District '{district_id}' not found.")
    return MaharashtraService.get_weather_for_district(district_id)


@router.get("/hydrology", response_model=HydrologySummaryOut, summary="River Basin & Reservoir Status")
async def get_hydrology():
    """
    Returns state-wide river gauge levels, danger-mark thresholds, and dam reservoir capacities.
    """
    return MaharashtraService.get_hydrology_summary()


@router.get("/risk/overview", response_model=StateRiskOverviewOut, summary="Maharashtra State Risk Posture")
async def get_state_risk_overview():
    """
    Evaluates multi-hazard risk across all 36 districts and returns overall state readiness posture.
    """
    return MaharashtraRiskService.get_state_risk_overview()


@router.get("/risk/district/{district_id}", response_model=DistrictRiskSummaryOut, summary="District Multi-Hazard Risk Evaluation")
async def get_district_risk(district_id: str):
    """
    Returns transparent mathematical multi-hazard risk breakdown for a single district.
    """
    try:
        return MaharashtraRiskService.evaluate_district_risk(district_id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/copilot/query", summary="Disaster Operations Copilot Query")
async def query_copilot(query_data: dict):
    """
    Interactive operational intelligence assistant for disaster management in Maharashtra.
    Executes grounded synthesis with mandatory deterministic fallback.
    """
    from services.copilot.engine import disaster_copilot, CopilotQueryRequest
    req = CopilotQueryRequest(
        query=query_data.get("query", ""),
        language=query_data.get("language", "en"),
        district_id=query_data.get("district_id"),
    )
    res = await disaster_copilot.query(req)
    return res.model_dump(mode="json")


@router.get("/operations/resources", summary="Emergency Response Forces Readiness")
async def get_response_forces():
    """
    Returns deployment and mobilization readiness for NDRF, SDRF, Fire, and Coast Guard.
    """
    from services.operations_service import OperationsService
    return OperationsService.get_resources()


@router.get("/operations/infrastructure", summary="Critical State Assets & Infrastructure")
async def get_critical_infrastructure():
    """
    Returns monitoring status for dams, trauma hospitals, bridges, and power assets.
    """
    from services.operations_service import OperationsService
    return OperationsService.get_infrastructure()


@router.get("/operations/corridors", summary="Highways, Expressways & Ghat Passes")
async def get_transport_corridors():
    """
    Returns operational conditions, transit restrictions, and road statuses.
    """
    from services.operations_service import OperationsService
    return OperationsService.get_corridors()


@router.get("/operations/crowd", summary="Pilgrimage & Mass Gathering Corridors")
async def get_crowd_intelligence():
    """
    Returns crowd density and medical readiness along major religious and public corridors.
    """
    from services.operations_service import OperationsService
    return OperationsService.get_crowd_intelligence()


@router.get("/operations/situation-brief", summary="Executive Operational Situation Briefing")
async def get_executive_situation_brief():
    """
    Returns current state-level emergency overview for leadership dashboards.
    """
    from services.operations_service import OperationsService
    return OperationsService.get_situation_brief()


@router.post("/auth/token", summary="Generate Role-Based Access Token")
async def generate_token(payload: dict):
    """
    Generates a signed JWT access token for testing and operational console dispatch.
    Roles: STATE_CONTROLLER, DISTRICT_COLLECTOR, FIELD_RESPONDER, PUBLIC_VIEWER
    """
    from services.auth.jwt_handler import create_access_token
    user_id = payload.get("user_id", "SEOC-CONTROLLER-01")
    role = payload.get("role", "STATE_CONTROLLER")
    district_id = payload.get("district_id")
    token = create_access_token(user_id=user_id, role=role, district_id=district_id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user_id,
        "role": role,
        "district_id": district_id,
    }


@router.get("/audit/logs", summary="Operational Traceability Audit Trail")
async def get_recent_audit_logs(limit: int = Query(50, ge=1, le=200)):
    """
    Returns immutable audit trail of operational commands, transitions, and dispatches.
    """
    from services.auth.audit import get_audit_logs
    return get_audit_logs(limit=limit)


@router.get("/system/health", summary="Maharashtra SEOC Subsystem Health")
async def get_maharashtra_system_health():
    """
    Returns consolidated operational health of Maharashtra SEOC components:
    36 districts, 6 divisions, connector registry, and Copilot engine.
    """
    from services.connectors.scheduler import connector_scheduler
    from services.copilot.engine import disaster_copilot
    return {
        "status": "OPERATIONAL",
        "administrative_districts": 36,
        "administrative_divisions": 6,
        "connectors_registered": len(connector_scheduler.get_status()),
        "copilot_engine": {
            "configured": bool(disaster_copilot.api_key),
            "mode": "LLM_SYNTHESIS" if disaster_copilot.api_key else "DETERMINISTIC_OPERATIONAL_FALLBACK",
        },
        "incident_subsystem": "ACTIVE",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }





