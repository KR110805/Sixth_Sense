from pydantic import BaseModel, Field
from typing import List, Optional
from fastapi import APIRouter, Body, HTTPException
from schemas.alert import (
    AlertPayload,
    AlertAcknowledgeRequest,
    AlertAcknowledgeResponse,
    AlarmStatusResponse,
    AlertEvaluationResponse,
)
from schemas.risk_fusion import FusionResponse
from services.alert_service import alert_service
from services.alert_decision_service import alert_decision_service

router = APIRouter(prefix="/alerts", tags=["Alerts & WiFi Alarm"])


@router.get("", response_model=List[AlertPayload], summary="Get all alerts (active and historical)")
async def get_all_alerts():
    """Returns all alerts (active alerts plus recent historical alerts)."""
    return alert_decision_service.get_all_alerts()


@router.get("/active", response_model=List[AlertPayload], summary="Get currently active emergency alerts")
async def get_active_alerts():
    """Returns all currently active (un-resolved) landslide hazard alerts."""
    return alert_decision_service.get_active_alerts()


@router.get("/status", response_model=AlarmStatusResponse, summary="Get physical ESP32 and Virtual Alarm status")
async def get_alarm_status():
    """Reports whether a physical ESP32 prototype or virtual alarm is connected, current alarm state, and mute status."""
    return alert_service.get_status()


@router.get("/recent", response_model=List[AlertPayload], summary="Get recent alerts")
async def get_recent_alerts():
    """Returns the most recent alerts triggered by the Risk Engine or Fusion Decision Service."""
    return alert_service.recent_alerts


@router.get("/{alert_id}", response_model=AlertPayload, summary="Get single alert by ID")
async def get_alert_by_id(alert_id: str):
    """Returns a single authoritative alert by its alert_id."""
    for alert in alert_decision_service.get_all_alerts():
        if alert.alert_id == alert_id:
            return alert
    raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")




class DemoAlertRequest(BaseModel):
    severity: str = Field("HIGH", description="Simulation severity: NORMAL, WARNING, HIGH, CRITICAL")
    location: str = Field("Shillong", description="Pilot location: shillong, guwahati, tawang")


@router.post("/demo", response_model=AlertEvaluationResponse, summary="Authoritative Web Demo Protocol simulation trigger")
async def trigger_demo_alert(payload: DemoAlertRequest = Body(...)):
    """
    Authoritative trigger for the SIXTH SENSE Web Command Center Demo Protocol.
    Creates exactly ONE authoritative demo alert for HIGH/CRITICAL, dispatching exactly ONE FCM push to topic 'sih26001_alerts'.
    NORMAL/RESET resolves the active demo alert without sending FCM.
    """
    return alert_decision_service.trigger_demo_alert(severity=payload.severity, location=payload.location)

@router.post("/evaluate", response_model=AlertEvaluationResponse, summary="Evaluate a FusionResponse for alert decision")
async def evaluate_alert(payload: FusionResponse = Body(...)):
    """
    Evaluates a Phase 4.5 Multi-Source Risk Fusion result against operational alerting policy.
    Applies deduplication, escalation (HIGH -> CRITICAL), and automatic resolution.
    """
    return alert_decision_service.evaluate_fusion(payload)


@router.post("/{alert_id}/ack", response_model=AlertAcknowledgeResponse, summary="Acknowledge alert by ID")
async def acknowledge_alert_by_id(
    alert_id: str,
    body: Optional[AlertAcknowledgeRequest] = Body(None),
):
    """
    Acknowledges and mutes an alert by its ID.
    Updates in-memory state and broadcasts MQTT ACK on ner/alerts/ack.
    """
    acknowledged_by = body.acknowledged_by if body else "operator"
    notes = body.notes if body else "Acknowledged via dashboard"
    req = AlertAcknowledgeRequest(
        alert_id=alert_id,
        acknowledged_by=acknowledged_by,
        notes=notes,
    )
    alert_decision_service.acknowledge_alert(alert_id, acknowledged_by, notes)
    return alert_service.acknowledge_alert(req)


@router.post("/silence", summary="Silence audio alarm without acknowledging alert")
async def silence_alarm():
    """Silences the audible buzzer/siren on the dashboard and physical/virtual alarm without marking the alert as acknowledged."""
    return alert_service.silence_alarm()


@router.post("/acknowledge", response_model=AlertAcknowledgeResponse, summary="Acknowledge and mute active alarm")
async def acknowledge_alert(
    request: Optional[AlertAcknowledgeRequest] = Body(None),
    alert_id: Optional[str] = None,
    acknowledged_by: Optional[str] = None,
):
    """Mutes the active buzzer on the dashboard, physical ESP32, and Virtual Alarm by broadcasting to ner/alerts/ack."""
    req_alert_id = request.alert_id if (request and request.alert_id) else (alert_id or "")
    req_ack_by = request.acknowledged_by if (request and request.acknowledged_by) else (acknowledged_by or "operator")
    req_notes = request.notes if request else None

    req = AlertAcknowledgeRequest(
        alert_id=req_alert_id,
        acknowledged_by=req_ack_by,
        notes=req_notes,
    )
    alert_decision_service.acknowledge_alert(
        req_alert_id,
        req_ack_by,
        req_notes,
    )
    return alert_service.acknowledge_alert(req)
