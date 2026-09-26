"""
SIH26001 - Incident Command & Field Verification Engine
Manages the rigorous 5-stage disaster response lifecycle:
  1. REPORTED  -> Initial unverified citizen/sensor/agency dispatch
  2. VERIFYING -> Ground team / drone deployed to verify site conditions
  3. CONFIRMED -> Physical hazard confirmed by authorized field officer
  4. RESPONDING -> SDRF / NDRF / QRT / Fire units executing rescue & relief
  5. RESOLVED   -> Hazard mitigated, all-clear issued, debrief logged

Integrates real-time WebSocket notifications to the State Operations Center.
"""

import logging
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc

from schemas.maharashtra import (
    IncidentOut,
    IncidentCreate,
    IncidentUpdate,
    FieldReportOut,
    FieldReportCreate,
)
from db.seeds.maharashtra_districts import INITIAL_INCIDENTS_DATA

logger = logging.getLogger("sih26001.services.incidents")

# Shared runtime operational store
try:
    from services.maharashtra_service import _IN_MEMORY_INCIDENTS as _RUNTIME_INCIDENTS
except Exception:
    try:
        from backend.services.maharashtra_service import _IN_MEMORY_INCIDENTS as _RUNTIME_INCIDENTS
    except Exception:
        _RUNTIME_INCIDENTS: Dict[str, Dict[str, Any]] = {
            inc["id"]: {
                **inc,
                "reported_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc),
            }
            for inc in INITIAL_INCIDENTS_DATA
        }

_RUNTIME_FIELD_REPORTS: Dict[str, List[Dict[str, Any]]] = {
    "INC-MH-2026-001": [
        {
            "id": "FR-001",
            "incident_id": "INC-MH-2026-001",
            "district_id": "raigad",
            "officer_name": "DySP R. Salunkhe",
            "agency": "Maharashtra Highway Police",
            "notes": "Visual confirmation: Northbound expressway bore blocked by 120 tons of basalt boulder debris. Heavy earthmovers clearing lane 3.",
            "status": "VERIFIED",
            "media_urls": [],
            "reported_at": datetime.now(timezone.utc),
        }
    ]
}


class IncidentLifecycleService:
    """Manages disaster incident lifecycle, transitions, and field reports."""

    ALLOWED_STAGES = ["REPORTED", "VERIFYING", "CONFIRMED", "RESPONDING", "RESOLVED"]

    @classmethod
    def get_incidents(
        cls,
        db: Optional[Session] = None,
        district_id: Optional[str] = None,
        stage: Optional[str] = None,
        severity: Optional[str] = None,
    ) -> List[IncidentOut]:
        """Queries active incidents with filtering."""
        if db:
            try:
                from models.maharashtra import Incident
                query = db.query(Incident)
                if district_id:
                    query = query.filter(Incident.district_id == district_id)
                if stage:
                    query = query.filter(Incident.stage == stage)
                if severity:
                    query = query.filter(Incident.severity == severity)
                records = query.order_by(desc(Incident.reported_at)).all()
                if records:
                    return [IncidentOut.model_validate(r) for r in records]
            except Exception as e:
                logger.warning(f"Database query failed, using runtime memory: {e}")

        incidents = list(_RUNTIME_INCIDENTS.values())
        if district_id:
            incidents = [i for i in incidents if i["district_id"].lower() == district_id.lower()]
        if stage:
            incidents = [i for i in incidents if i["stage"].upper() == stage.upper()]
        if severity:
            incidents = [i for i in incidents if i["severity"].upper() == severity.upper()]

        return [IncidentOut(**i) for i in sorted(incidents, key=lambda x: str(x.get("reported_at")), reverse=True)]

    @classmethod
    def get_incident_by_id(cls, incident_id: str, db: Optional[Session] = None) -> Optional[IncidentOut]:
        """Retrieves single incident."""
        if db:
            try:
                from models.maharashtra import Incident
                record = db.query(Incident).filter(Incident.id == incident_id).first()
                if record:
                    return IncidentOut.model_validate(record)
            except Exception as e:
                logger.warning(f"DB incident lookup failed: {e}")

        if incident_id in _RUNTIME_INCIDENTS:
            return IncidentOut(**_RUNTIME_INCIDENTS[incident_id])
        return None

    @classmethod
    def create_incident(cls, data: IncidentCreate, db: Optional[Session] = None) -> IncidentOut:
        """Creates a new incident record."""
        now = datetime.now(timezone.utc)
        incident_id = f"INC-MH-{now.strftime('%Y%m%d')}-{len(_RUNTIME_INCIDENTS) + 1:03d}"

        incident_dict = {
            "id": incident_id,
            "district_id": data.district_id,
            "title": data.title,
            "hazard_type": data.hazard_type,
            "severity": data.severity,
            "stage": data.stage,
            "latitude": data.latitude,
            "longitude": data.longitude,
            "location_name": data.location_name or data.title,
            "reporter_type": data.reporter_type,
            "description": data.description,
            "affected_population": data.affected_population,
            "casualties_count": data.casualties_count,
            "dispatched_teams": data.dispatched_teams,
            "reported_at": now,
            "updated_at": now,
        }

        if db:
            try:
                from models.maharashtra import Incident
                from geoalchemy2.elements import WKTElement
                new_inc = Incident(
                    id=incident_id,
                    district_id=data.district_id,
                    title=data.title,
                    hazard_type=data.hazard_type,
                    severity=data.severity,
                    stage=data.stage,
                    latitude=data.latitude,
                    longitude=data.longitude,
                    geom=WKTElement(f"POINT({data.longitude} {data.latitude})", srid=4326),
                    location_name=data.location_name,
                    reporter_type=data.reporter_type,
                    description=data.description,
                    affected_population=data.affected_population,
                    casualties_count=data.casualties_count,
                    dispatched_teams=data.dispatched_teams,
                    reported_at=now,
                    updated_at=now,
                )
                db.add(new_inc)
                db.commit()
                db.refresh(new_inc)
                _RUNTIME_INCIDENTS[incident_id] = incident_dict
                return IncidentOut.model_validate(new_inc)
            except Exception as e:
                logger.warning(f"Failed to persist incident in DB: {e}")
                db.rollback()

        _RUNTIME_INCIDENTS[incident_id] = incident_dict
        return IncidentOut(**incident_dict)

    @classmethod
    def transition_stage(
        cls,
        incident_id: str,
        target_stage: str,
        officer_name: Optional[str] = None,
        notes: Optional[str] = None,
        db: Optional[Session] = None,
    ) -> Optional[IncidentOut]:
        """
        Validates and transitions incident stage along the 5-stage lifecycle.
        Broadcasts status change across WebSockets.
        """
        target = target_stage.upper()
        if target not in cls.ALLOWED_STAGES:
            raise ValueError(f"Invalid stage '{target_stage}'. Must be one of {cls.ALLOWED_STAGES}")

        now = datetime.now(timezone.utc)
        log_entry = f"[{target} by {officer_name or 'SEOC Controller'} @ {now.strftime('%H:%M:%S')}] {notes or ''}".strip()

        if db:
            try:
                from models.maharashtra import Incident
                inc = db.query(Incident).filter(Incident.id == incident_id).first()
                if inc:
                    inc.stage = target
                    inc.updated_at = now
                    inc.description = f"{inc.description or ''}\n{log_entry}".strip()
                    db.commit()
                    db.refresh(inc)
                    out = IncidentOut.model_validate(inc)
                    cls._notify_ws_stage_change(out)
                    return out
            except Exception as e:
                logger.warning(f"DB incident stage transition failed: {e}")
                db.rollback()

        if incident_id in _RUNTIME_INCIDENTS:
            inc = _RUNTIME_INCIDENTS[incident_id]
            inc["stage"] = target
            inc["updated_at"] = now
            inc["description"] = f"{inc.get('description', '')}\n{log_entry}".strip()
            out = IncidentOut(**inc)
            cls._notify_ws_stage_change(out)
            return out

        return None

    @classmethod
    def verify_incident(
        cls,
        incident_id: str,
        verification_status: str,
        officer_name: Optional[str] = None,
        notes: Optional[str] = None,
        db: Optional[Session] = None,
    ) -> Optional[IncidentOut]:
        """
        Marks an incident as VERIFIED or DISMISSED by authorized authority.
        """
        status_norm = verification_status.upper()
        if status_norm not in ["UNVERIFIED", "VERIFIED", "DISMISSED"]:
            raise ValueError(f"Invalid verification status '{verification_status}'")

        now = datetime.now(timezone.utc)
        note_entry = f"[Verification {status_norm} by {officer_name or 'District Authority'} @ {now.strftime('%H:%M:%S')}] {notes or ''}".strip()

        if incident_id in _RUNTIME_INCIDENTS:
            inc = _RUNTIME_INCIDENTS[incident_id]
            inc["verification_status"] = status_norm
            inc["updated_at"] = now
            inc["description"] = f"{inc.get('description', '')}\n{note_entry}".strip()
            # If verifying and currently REPORTED, advance stage to CONFIRMED
            if status_norm == "VERIFIED" and inc.get("stage") in ["REPORTED", "VERIFYING"]:
                inc["stage"] = "CONFIRMED"
            elif status_norm == "DISMISSED":
                inc["stage"] = "RESOLVED"
            out = IncidentOut(**inc)
            cls._notify_ws_stage_change(out)
            return out

        return None

    @classmethod
    def escalate_to_state(
        cls,
        incident_id: str,
        escalation_reason: str,
        officer_name: Optional[str] = None,
        db: Optional[Session] = None,
    ) -> Optional[IncidentOut]:
        """
        Escalates a district incident to the State Emergency Operations Center (SEOC).
        """
        now = datetime.now(timezone.utc)
        esc_entry = f"[ESCALATED TO STATE SEOC by {officer_name or 'DEOC Collector'} @ {now.strftime('%H:%M:%S')}]: {escalation_reason}"

        if incident_id in _RUNTIME_INCIDENTS:
            inc = _RUNTIME_INCIDENTS[incident_id]
            inc["escalated_to_state"] = True
            inc["escalation_reason"] = escalation_reason
            inc["updated_at"] = now
            inc["description"] = f"{inc.get('description', '')}\n{esc_entry}".strip()
            out = IncidentOut(**inc)
            cls._notify_ws_stage_change(out)
            return out

        return None

    @classmethod
    def add_field_report(
        cls,
        incident_id: str,
        data: FieldReportCreate,
        db: Optional[Session] = None,
    ) -> FieldReportOut:
        """Submits a ground-truth field report linked to an incident."""
        now = datetime.now(timezone.utc)
        report_id = f"FR-{now.strftime('%Y%m%d')}-{len(_RUNTIME_FIELD_REPORTS.get(incident_id, [])) + 1:03d}"

        report_dict = {
            "id": report_id,
            "incident_id": incident_id,
            "district_id": data.district_id,
            "officer_name": data.officer_name,
            "agency": data.agency,
            "notes": data.notes,
            "status": data.status,
            "media_urls": data.media_urls,
            "reported_at": now,
        }

        if db:
            try:
                from models.maharashtra import FieldReport
                new_fr = FieldReport(
                    id=report_id,
                    incident_id=incident_id,
                    district_id=data.district_id,
                    officer_name=data.officer_name,
                    agency=data.agency,
                    notes=data.notes,
                    status=data.status,
                    media_urls=data.media_urls,
                    reported_at=now,
                )
                db.add(new_fr)
                db.commit()
                db.refresh(new_fr)
                if incident_id not in _RUNTIME_FIELD_REPORTS:
                    _RUNTIME_FIELD_REPORTS[incident_id] = []
                _RUNTIME_FIELD_REPORTS[incident_id].append(report_dict)
                return FieldReportOut.model_validate(new_fr)
            except Exception as e:
                logger.warning(f"DB field report persistence failed: {e}")
                db.rollback()

        if incident_id not in _RUNTIME_FIELD_REPORTS:
            _RUNTIME_FIELD_REPORTS[incident_id] = []
        _RUNTIME_FIELD_REPORTS[incident_id].append(report_dict)
        return FieldReportOut(**report_dict)

    @classmethod
    def get_field_reports(cls, incident_id: str, db: Optional[Session] = None) -> List[FieldReportOut]:
        """Retrieves all ground verification reports for an incident."""
        if db:
            try:
                from models.maharashtra import FieldReport
                records = db.query(FieldReport).filter(FieldReport.incident_id == incident_id).order_by(desc(FieldReport.reported_at)).all()
                if records:
                    return [FieldReportOut.model_validate(r) for r in records]
            except Exception as e:
                logger.warning(f"DB field reports fetch failed: {e}")

        reports = _RUNTIME_FIELD_REPORTS.get(incident_id, [])
        return [FieldReportOut(**r) for r in reports]

    @classmethod
    def _notify_ws_stage_change(cls, incident: IncidentOut):
        """Dispatches real-time broadcast via WebSocket manager."""
        try:
            from services.ws_manager import ws_manager
            import asyncio
            msg = {
                "type": "INCIDENT_STAGE_UPDATED",
                "incident_id": incident.id,
                "district_id": incident.district_id,
                "stage": incident.stage,
                "severity": incident.severity,
                "title": incident.title,
                "timestamp": incident.updated_at.isoformat() if incident.updated_at else datetime.now(timezone.utc).isoformat(),
            }
            # Attempt to schedule broadcast if an event loop is running
            try:
                loop = asyncio.get_running_loop()
                loop.create_task(ws_manager.broadcast(msg))
            except RuntimeError:
                pass
        except Exception as e:
            logger.debug(f"WS notification deferred: {e}")
