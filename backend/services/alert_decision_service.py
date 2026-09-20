"""
SIH26001 - Phase 5.2: Alert Decision Service

Responsible for evaluating Phase 4.5 Risk Fusion outputs (FusionResponse)
against operational alerting policies with deduplication, escalation,
and lifecycle management.

Policies:
- LOW: No emergency alert (resolves any existing active alert for location).
- MODERATE: WATCH state only (no automatic emergency siren/alert dispatch).
- HIGH: Warning alert dispatched to MQTT and Virtual Alarm (HIGH_ALERT).
- CRITICAL: Emergency evacuation alert dispatched to MQTT and Virtual Alarm (CRITICAL_ALARM).

Deduplication:
- Prevents generating a duplicate alert every 15-second frontend refresh cycle.
- Escalates from HIGH to CRITICAL with audit linkage when severity increases.
- Resolves active alert when risk drops below warning threshold.
"""

import time
import logging
import threading
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any, Union

from schemas.alert import (
    AlertPayload,
    AlertEvaluationResponse,
    AlertAcknowledgeRequest,
    AlertAcknowledgeResponse,
)
from schemas.risk_fusion import FusionResponse
from services.alert_service import alert_service

logger = logging.getLogger(__name__)

PILOT_COORDS = {
    "guwahati": (26.1445, 91.7362),
    "shillong": (25.5788, 91.8933),
    "tawang": (27.5861, 91.8694),
}

PILOT_INFRASTRUCTURE = {
    "guwahati": [
        "NH-27 East-West Corridor & Guwahati-Shillong Road",
        "Kamrup Metropolitan valley drainage basin",
        "Brahmaputra water intake & transmission sub-stations",
    ],
    "shillong": [
        "NH-106 / GS Road arterial connection to Assam",
        "East Khasi Hills ridge residential settlements",
        "Umiam hydroelectric catchment corridors",
    ],
    "tawang": [
        "NH-13 Trans-Arunachal Highway & Sela Pass corridor",
        "Alpine border settlements & monastic clusters",
        "Strategic civil logistical route & telecom relay towers",
    ],
}


class AlertDecisionService:
    def __init__(self):
        # Keyed by location lowercase (e.g. "shillong") -> active AlertPayload
        self.active_alerts: Dict[str, AlertPayload] = {}
        self._location_locks: Dict[str, threading.Lock] = {}
        self._locks_lock = threading.Lock()

    def _get_location_lock(self, location: str) -> threading.Lock:
        """Thread-safe and asyncio-compatible per-location lock retrieval."""
        loc_key = location.lower().strip()
        with self._locks_lock:
            if loc_key not in self._location_locks:
                self._location_locks[loc_key] = threading.Lock()
            return self._location_locks[loc_key]

    def reset(self):
        """Reset in-memory active alerts, locks and state (useful for test isolation)."""
        with self._locks_lock:
            self.active_alerts.clear()
            self._location_locks.clear()
        alert_service.active_alert = None
        alert_service.recent_alerts.clear()
        alert_service.current_alarm_state = "IDLE"
        if hasattr(alert_service, "fcm_dispatched_alert_ids"):
            alert_service.fcm_dispatched_alert_ids.clear()
        try:
            from services.fcm_dispatcher import fcm_dispatcher
            fcm_dispatcher.reset_history()
        except Exception:
            pass

    def _extract_drivers(self, fusion: FusionResponse) -> List[str]:
        """Extract human-readable physical drivers directly from the fusion evidence contributions."""
        drivers: List[str] = []
        # Sort evidence contributions by weighted contribution descending
        sorted_contribs = sorted(
            [c for c in fusion.evidence_contributions if c.available],
            key=lambda x: x.weighted_contribution,
            reverse=True,
        )

        for c in sorted_contribs:
            if c.source == "susceptibility":
                label = f"Terrain Susceptibility ({c.raw_score:.1f}/100, dynamic weight {c.active_weight*100:.0f}%)"
            elif c.source == "rsf_early_warning":
                label = f"RSF Pre-Failure Kinematic ML ({c.raw_score:.1f}/100, dynamic weight {c.active_weight*100:.0f}%)"
            elif c.source == "environmental":
                label = f"Live Environmental Conditions ({c.raw_score:.1f}/100, dynamic weight {c.active_weight*100:.0f}%)"
            else:
                label = f"{c.source.capitalize()} Signal ({c.raw_score:.1f}/100)"
            drivers.append(label)

        # Append conflict notice if present
        for conflict in fusion.conflicts:
            drivers.append(f"Physical Conflict: {conflict.description}")

        return drivers

    def evaluate_fusion(self, fusion: Union[FusionResponse, Dict[str, Any]]) -> AlertEvaluationResponse:
        """
        Evaluates a multi-source risk fusion assessment.
        Decides whether to dispatch a new alert, deduplicate, escalate, or resolve.
        Concurrency-safe: critical state mutation is protected by a per-location lock,
        and external I/O dispatch occurs outside the lock.
        """
        # Support both Pydantic model and raw dict
        if isinstance(fusion, dict):
            try:
                fusion = FusionResponse.model_validate(fusion)
            except Exception as e:
                return AlertEvaluationResponse(
                    decision="NO_ALERT",
                    reason=f"Invalid fusion payload: {str(e)}",
                    severity=None,
                    alert=None,
                )

        if not fusion or not fusion.location:
            return AlertEvaluationResponse(
                decision="NO_ALERT",
                reason="Empty or missing fusion location",
                severity=None,
                alert=None,
            )

        loc_key = fusion.location.lower().strip()
        loc_name = loc_key.capitalize()
        coordinates = PILOT_COORDS.get(loc_key)
        if coordinates is None:
            return AlertEvaluationResponse(
                decision="NO_ALERT",
                reason=f"Coordinates are UNAVAILABLE for monitored location '{fusion.location}'; alert was not created.",
                severity=None,
                alert=None,
            )
        lat, lon = coordinates
        infra = PILOT_INFRASTRUCTURE.get(loc_key, ["Local arterial transport corridor", "Monitored slope sector"])

        severity = fusion.risk_level.upper() if fusion.risk_level else "LOW"
        risk_score = float(fusion.risk_score)
        now_iso = datetime.now(timezone.utc).isoformat()

        logger.info(
            f"[ALERT_EVAL_START] location={loc_name} severity={severity} risk_score={risk_score:.1f}"
        )

        alert_to_dispatch: Optional[AlertPayload] = None
        eval_response: Optional[AlertEvaluationResponse] = None

        with self._get_location_lock(loc_key):
            # Check existing active alert for this location
            existing_active = self.active_alerts.get(loc_key)
            if existing_active:
                if existing_active.status != "ACTIVE":
                    existing_active = None
                elif existing_active.expires_at:
                    try:
                        exp_dt = datetime.fromisoformat(existing_active.expires_at.replace("Z", "+00:00"))
                        if exp_dt <= datetime.now(timezone.utc):
                            logger.info(f"Active alert {existing_active.alert_id} for {loc_name} has expired; resolving.")
                            existing_active.status = "RESOLVED"
                            if loc_key in self.active_alerts:
                                del self.active_alerts[loc_key]
                            existing_active = None
                    except Exception:
                        pass

            # Protect active demo alerts from ANY background risk evaluations
            is_active_demo = existing_active and (
                getattr(existing_active, "source", None) == "sih26001_demo"
                or existing_active.alert_id.startswith("ALT-DEMO-")
            )
            if is_active_demo:
                if severity in ["LOW", "NORMAL", "RESET"]:
                    logger.info(
                        f"[ALERT_DEDUPLICATED] location={loc_name} active_demo_id={existing_active.alert_id} "
                        "retained against background LOW evaluation."
                    )
                    return AlertEvaluationResponse(
                        decision="NO_ALERT",
                        reason=f"Nominal background risk evaluation for {loc_name}. Active demo alert {existing_active.alert_id} retained.",
                        severity="LOW",
                        alert=None,
                    )
                elif severity == "MODERATE":
                    logger.info(
                        f"[ALERT_DEDUPLICATED] location={loc_name} active_demo_id={existing_active.alert_id} "
                        "retained against background MODERATE evaluation."
                    )
                    return AlertEvaluationResponse(
                        decision="WATCH",
                        reason=f"Advisory watch background evaluation for {loc_name}. Active demo alert {existing_active.alert_id} retained.",
                        severity="MODERATE",
                        alert=None,
                    )
                else:  # HIGH or CRITICAL
                    logger.info(
                        f"[ALERT_DEDUPLICATED] location={loc_name} active_demo_id={existing_active.alert_id} "
                        f"retained against background {severity} evaluation."
                    )
                    return AlertEvaluationResponse(
                        decision="ALREADY_ACTIVE",
                        reason=f"Active demo alert {existing_active.alert_id} for {loc_name} is protected and retained. Background risk evaluation not applied.",
                        severity=existing_active.severity,
                        alert=existing_active,
                    )

            # -------------------------------------------------------------
            # POLICY 1: LOW RISK -> No alert (resolves existing active alert)
            # -------------------------------------------------------------
            if severity == "LOW":
                if existing_active:
                    # Anti-flapping: Do not resolve on zero/minimal evidence evaluations
                    if getattr(fusion, "data_quality", None) and (
                        fusion.data_quality.sources_present == 0
                        or fusion.data_quality.quality_tier == "MINIMAL"
                    ):
                        return AlertEvaluationResponse(
                            decision="ALREADY_ACTIVE",
                            reason=f"Retaining active {existing_active.severity} alert for {loc_name}; incoming evaluation has minimal evidence.",
                            severity=existing_active.severity,
                            alert=existing_active,
                        )

                    existing_active.status = "RESOLVED"
                    del self.active_alerts[loc_key]
                    logger.info(f"Resolved active alert {existing_active.alert_id} for {loc_name} (risk dropped to LOW).")
                    if not any(a.severity in ["HIGH", "CRITICAL"] and a.status == "ACTIVE" for a in self.active_alerts.values()):
                        alert_service.current_alarm_state = "NORMAL"
                    return AlertEvaluationResponse(
                        decision="RESOLVED",
                        reason=f"Risk score {risk_score:.1f} returned to LOW nominal state. Active alert resolved.",
                        severity="LOW",
                        alert=existing_active,
                    )
                return AlertEvaluationResponse(
                    decision="NO_ALERT",
                    reason=f"Risk level LOW ({risk_score:.1f}/100) is within nominal limits. No alert required.",
                    severity="LOW",
                    alert=None,
                )

            # -------------------------------------------------------------
            # POLICY 2: MODERATE RISK -> WATCH only (no emergency siren/alert)
            # -------------------------------------------------------------
            if severity == "MODERATE":
                if existing_active:
                    if getattr(fusion, "data_quality", None) and (
                        fusion.data_quality.sources_present == 0
                        or fusion.data_quality.quality_tier == "MINIMAL"
                    ):
                        return AlertEvaluationResponse(
                            decision="ALREADY_ACTIVE",
                            reason=f"Retaining active {existing_active.severity} alert for {loc_name}; incoming evaluation has minimal evidence.",
                            severity=existing_active.severity,
                            alert=existing_active,
                        )

                    existing_active.status = "RESOLVED"
                    del self.active_alerts[loc_key]
                    logger.info(f"Resolved active alert {existing_active.alert_id} for {loc_name} (risk dropped to MODERATE).")
                    if not any(a.severity in ["HIGH", "CRITICAL"] and a.status == "ACTIVE" for a in self.active_alerts.values()):
                        alert_service.current_alarm_state = "WARNING"
                    return AlertEvaluationResponse(
                        decision="RESOLVED",
                        reason=f"Risk level dropped to MODERATE ({risk_score:.1f}/100). Emergency alert resolved to WATCH state.",
                        severity="MODERATE",
                        alert=existing_active,
                    )
                return AlertEvaluationResponse(
                    decision="WATCH",
                    reason=f"Risk level MODERATE ({risk_score:.1f}/100) designated as advisory WATCH state without emergency siren.",
                    severity="MODERATE",
                    alert=None,
                )

            # -------------------------------------------------------------
            # POLICY 3: HIGH or CRITICAL -> Generate or manage alert
            # -------------------------------------------------------------
            if severity in ["HIGH", "CRITICAL"]:
                # DEDUPLICATION CHECK 1: Same active severity already running -> deduplicate
                if existing_active and existing_active.severity == severity:
                    logger.info(
                        f"[ALERT_DEDUPLICATED] location={loc_name} severity={severity} "
                        f"existing_alert_id={existing_active.alert_id} - duplicate suppressed"
                    )
                    return AlertEvaluationResponse(
                        decision="ALREADY_ACTIVE",
                        reason=f"Active {severity} alert already exists for {loc_name} ({existing_active.alert_id}). Deduplicated.",
                        severity=severity,
                        alert=existing_active,
                    )

                # DEDUPLICATION CHECK 2: Existing CRITICAL active, incoming HIGH -> retain CRITICAL
                if existing_active and existing_active.severity == "CRITICAL" and severity == "HIGH":
                    logger.info(
                        f"[ALERT_DEDUPLICATED] location={loc_name} existing CRITICAL alert {existing_active.alert_id} "
                        "retained against incoming HIGH evaluation."
                    )
                    return AlertEvaluationResponse(
                        decision="ALREADY_ACTIVE",
                        reason=f"Active CRITICAL alert already exists for {loc_name} ({existing_active.alert_id}). Retained to prevent flapping.",
                        severity="CRITICAL",
                        alert=existing_active,
                    )

                # ESCALATION CHECK: HIGH -> CRITICAL
                escalated_from_id = None
                if existing_active and existing_active.severity == "HIGH" and severity == "CRITICAL":
                    existing_active.status = "ESCALATED"
                    escalated_from_id = existing_active.alert_id

                alert_id = f"ALT-{loc_key.upper()[:3]}-{int(time.time())}-{uuid.uuid4().hex[:4].upper()}"
                title = (
                    f"CRITICAL LANDSLIDE EMERGENCY — {loc_name.upper()}"
                    if severity == "CRITICAL"
                    else f"High Landslide Warning — {loc_name}"
                )
                message = (
                    f"Severe multi-source landslide acceleration detected at {loc_name} ({risk_score:.1f}/100). Evacuation protocol standby."
                    if severity == "CRITICAL"
                    else f"Elevated landslide hazard detected at {loc_name} from multi-source physical observation ({risk_score:.1f}/100)."
                )
                recommended_response = (
                    "IMMEDIATE EVACUATION PROTOCOL: Alert District Magistrate & NDRF. Direct downslope evacuation."
                    if severity == "CRITICAL"
                    else "HEIGHTENED WARNING: Notify local administration. Restrict arterial traffic on exposed cuts."
                )

                drivers = self._extract_drivers(fusion)
                fusion_sources = {
                    "susceptibility": any(
                        c.available and c.source in {"susceptibility", "terrain"}
                        for c in fusion.evidence_contributions
                    ),
                    "rsf": any(
                        c.available and c.source in {"rsf_early_warning", "ground"}
                        for c in fusion.evidence_contributions
                    ),
                    "environment": any(
                        c.available and c.source in {"environmental", "rainfall", "soil", "satellite"}
                        for c in fusion.evidence_contributions
                    ),
                }

                now_dt = datetime.now(timezone.utc)
                exp_iso = (now_dt + timedelta(hours=1)).isoformat()
                alert = AlertPayload(
                    alert_id=alert_id,
                    location=loc_name,
                    latitude=lat,
                    longitude=lon,
                    severity=severity,
                    risk_score=risk_score,
                    timestamp=now_iso,
                    expires_at=exp_iso,
                    title=title,
                    message=message,
                    drivers=drivers,
                    data_quality=fusion.data_quality.quality_tier if fusion.data_quality else "FULL",
                    fusion_sources=fusion_sources,
                    acknowledged=False,
                    status="ACTIVE",
                    escalated_from=escalated_from_id,
                    provenance={
                        "model_version": fusion.model_version,
                        "governance_note": fusion.governance_note,
                        "sources_present": fusion.data_quality.sources_present if fusion.data_quality else 0,
                        "evidence_completeness": fusion.data_quality.evidence_completeness if fusion.data_quality else 0.0,
                    },
                    source="risk_fusion",
                    affected_infrastructure=infra,
                    recommended_response=recommended_response,
                )

                # Store in active map atomically while holding the lock
                self.active_alerts[loc_key] = alert

                decision = "ESCALATED" if escalated_from_id else "CREATED"
                reason = (
                    f"Alert escalated from HIGH ({escalated_from_id}) to CRITICAL for {loc_name} ({risk_score:.1f}/100)."
                    if escalated_from_id
                    else f"New {severity} alert created for {loc_name} ({risk_score:.1f}/100)."
                )

                if escalated_from_id:
                    logger.info(
                        f"[ALERT_ESCALATED] location={loc_name} from_id={escalated_from_id} "
                        f"to_id={alert_id} severity=CRITICAL risk_score={risk_score:.1f}"
                    )
                else:
                    logger.info(
                        f"[ALERT_CREATED] location={loc_name} alert_id={alert_id} "
                        f"severity={severity} risk_score={risk_score:.1f}"
                    )

                alert_to_dispatch = alert
                eval_response = AlertEvaluationResponse(
                    decision=decision,
                    reason=reason,
                    severity=severity,
                    alert=alert,
                )

        # Dispatch via AlertService OUTSIDE the lock to keep lock duration < 1ms
        if alert_to_dispatch is not None:
            alert_service.dispatch_alert(alert_to_dispatch)

        if eval_response is not None:
            return eval_response

        return AlertEvaluationResponse(
            decision="NO_ALERT",
            reason=f"Unrecognized severity: {severity}",
            severity=severity,
            alert=None,
        )

    def get_active_alerts(self) -> List[AlertPayload]:
        """Returns list of all currently active (un-resolved) alerts without duplicates."""
        seen_ids = set()
        result: List[AlertPayload] = []
        for a in self.active_alerts.values():
            if a.status == "ACTIVE" and a.alert_id not in seen_ids:
                seen_ids.add(a.alert_id)
                result.append(a)
        return result

    def get_all_alerts(self) -> List[AlertPayload]:
        """Returns all alerts (active alerts + recent alert history without duplicates)."""
        seen_ids = set()
        combined: List[AlertPayload] = []

        # Active first
        for a in self.active_alerts.values():
            if a.alert_id not in seen_ids:
                seen_ids.add(a.alert_id)
                combined.append(a)

        # Recent alerts from AlertService
        for a in alert_service.recent_alerts:
            if a.alert_id not in seen_ids:
                seen_ids.add(a.alert_id)
                combined.append(a)

        return combined

    def acknowledge_alert(
        self,
        alert_id: str,
        acknowledged_by: str = "operator",
        notes: Optional[str] = None,
        operator: Optional[str] = None,
    ) -> bool:
        """Marks alert acknowledged across active registry and recent history, and broadcasts MQTT ACK."""
        ack_user = operator or acknowledged_by or "operator"
        ack_time = datetime.now(timezone.utc).isoformat()
        target_alert: Optional[AlertPayload] = None

        # Check in active_alerts
        for loc, alert in self.active_alerts.items():
            if alert.alert_id == alert_id:
                alert.acknowledged = True
                alert.acknowledged_by = ack_user
                alert.acknowledged_at = ack_time
                target_alert = alert
                break

        # Check in AlertService recent_alerts
        for alert in alert_service.recent_alerts:
            if alert.alert_id == alert_id:
                alert.acknowledged = True
                alert.acknowledged_by = ack_user
                alert.acknowledged_at = ack_time
                if not target_alert:
                    target_alert = alert

        # Broadcast via AlertService MQTT ack
        req = AlertAcknowledgeRequest(
            alert_id=alert_id,
            acknowledged_by=ack_user,
            notes=notes,
        )
        alert_service.acknowledge_alert(req)

        return target_alert is not None

    def trigger_demo_alert(
        self,
        severity: str = "HIGH",
        location: str = "Shillong",
    ) -> AlertEvaluationResponse:
        """
        Authoritative Web Demo Protocol simulation trigger.
        Produces exactly ONE authoritative demo alert for HIGH/CRITICAL, which triggers
        exactly ONE FCM push to topic 'sih26001_alerts'.
        Re-evaluating the same demo alert reuses the existing active alert (deduplicated).
        NORMAL/RESET resolves the active demo alert without sending FCM.
        Concurrency-safe: protected by per-location lock, dispatch occurs outside lock.
        """
        loc_key = location.lower().strip()
        loc_name = loc_key.capitalize()
        coordinates = PILOT_COORDS.get(loc_key, (25.5788, 91.8933))
        lat, lon = coordinates
        infra = PILOT_INFRASTRUCTURE.get(loc_key, ["Local arterial transport corridor", "Demo simulation sector"])

        sev = severity.upper().strip()
        demo_loc_key = f"demo_{loc_key}"
        logger.info(f"[DEMO_ALERT_START] location={loc_name} severity={sev}")

        alert_to_dispatch: Optional[AlertPayload] = None
        eval_response: Optional[AlertEvaluationResponse] = None

        with self._get_location_lock(loc_key):
            # Find existing active demo alert
            existing_demo = None
            for key, a in list(self.active_alerts.items()):
                if (key == demo_loc_key or key == loc_key) and a.status == "ACTIVE" and (
                    getattr(a, "source", None) == "sih26001_demo" or a.alert_id.startswith("ALT-DEMO-")
                ):
                    existing_demo = a
                    break

            # Case 1: NORMAL or RESET -> resolve active demo alert
            if sev in ["NORMAL", "RESET", "LOW"]:
                if existing_demo:
                    existing_demo.status = "RESOLVED"
                    if demo_loc_key in self.active_alerts:
                        del self.active_alerts[demo_loc_key]
                    if loc_key in self.active_alerts and getattr(self.active_alerts[loc_key], "source", None) == "sih26001_demo":
                        del self.active_alerts[loc_key]
                    logger.info(f"Demo Protocol simulation reset to NORMAL for {loc_name}. Demo alert resolved.")
                    if not any(a.severity in ["HIGH", "CRITICAL"] and a.status == "ACTIVE" for a in self.active_alerts.values()):
                        alert_service.current_alarm_state = "NORMAL"
                    return AlertEvaluationResponse(
                        decision="RESOLVED",
                        reason=f"Demo Protocol simulation reset to NORMAL for {loc_name}. Active demo alert resolved.",
                        severity="LOW",
                        alert=existing_demo,
                    )
                return AlertEvaluationResponse(
                    decision="NO_ALERT",
                    reason=f"Demo Protocol in nominal state for {loc_name}. No active demo alert.",
                    severity="LOW",
                    alert=None,
                )

            # Case 2: WARNING -> advisory demo alert without siren or FCM push
            if sev in ["WARNING", "MODERATE"]:
                if existing_demo and existing_demo.severity == "WARNING":
                    logger.info(
                        f"[DEMO_ALERT_DEDUPLICATED] location={loc_name} existing_demo_id={existing_demo.alert_id} "
                        "severity=WARNING - duplicate suppressed"
                    )
                    return AlertEvaluationResponse(
                        decision="ALREADY_ACTIVE",
                        reason=f"Demo WARNING alert already active for {loc_name} ({existing_demo.alert_id}). Deduplicated.",
                        severity="WARNING",
                        alert=existing_demo,
                    )
                now_dt = datetime.now(timezone.utc)
                alert_id = f"ALT-DEMO-{loc_key.upper()[:3]}-{int(time.time())}-{uuid.uuid4().hex[:4].upper()}"
                exp_time = (now_dt + timedelta(hours=1)).isoformat()
                demo_warn = AlertPayload(
                    alert_id=alert_id,
                    location=loc_name,
                    latitude=lat,
                    longitude=lon,
                    severity="WARNING",
                    risk_score=55.0,
                    timestamp=now_dt.isoformat(),
                    expires_at=exp_time,
                    title=f"DEMO PROTOCOL WARNING — {loc_name.upper()}",
                    message=f"SIMULATED ADVISORY: Demo Protocol Phase 1 Warning initiated for {loc_name}.",
                    drivers=["Demo Protocol Warning Simulation"],
                    data_quality="FULL",
                    fusion_sources={"susceptibility": True, "rsf": True, "environment": True},
                    acknowledged=False,
                    status="ACTIVE",
                    source="sih26001_demo",
                    affected_infrastructure=infra,
                    recommended_response="SIMULATION ADVISORY: Heightened awareness. Awaiting potential escalation.",
                )
                self.active_alerts[demo_loc_key] = demo_warn
                logger.info(f"[DEMO_ALERT_CREATED] location={loc_name} alert_id={alert_id} severity=WARNING")
                return AlertEvaluationResponse(
                    decision="CREATED",
                    reason=f"Demo WARNING alert created for {loc_name} ({alert_id}).",
                    severity="WARNING",
                    alert=demo_warn,
                )

            # Case 3: HIGH or CRITICAL -> authoritative demo emergency alert (fires ONE FCM push)
            if sev in ["HIGH", "CRITICAL"]:
                if existing_demo and existing_demo.severity == sev:
                    logger.info(
                        f"[DEMO_ALERT_DEDUPLICATED] location={loc_name} existing_demo_id={existing_demo.alert_id} "
                        f"severity={sev} - duplicate suppressed"
                    )
                    return AlertEvaluationResponse(
                        decision="ALREADY_ACTIVE",
                        reason=f"Active demo {sev} alert already exists for {loc_name} ({existing_demo.alert_id}). Deduplicated.",
                        severity=sev,
                        alert=existing_demo,
                    )

                escalated_from_id = None
                if existing_demo and existing_demo.severity == "HIGH" and sev == "CRITICAL":
                    existing_demo.status = "ESCALATED"
                    escalated_from_id = existing_demo.alert_id

                now_dt = datetime.now(timezone.utc)
                alert_id = f"ALT-DEMO-{loc_key.upper()[:3]}-{int(time.time())}-{uuid.uuid4().hex[:4].upper()}"
                exp_time = (now_dt + timedelta(hours=1)).isoformat()
                alert = AlertPayload(
                    alert_id=alert_id,
                    location=loc_name,
                    latitude=lat,
                    longitude=lon,
                    severity=sev,
                    risk_score=85.0 if sev == "HIGH" else 95.0,
                    timestamp=now_dt.isoformat(),
                    expires_at=exp_time,
                    title=f"DEMO EMERGENCY PROTOCOL — {loc_name.upper()} ({sev})",
                    message=f"SIMULATED HAZARD: Authoritative Demo Protocol alert triggered from Web Command Center for {loc_name}.",
                    drivers=["Web Command Center Demo Simulation", "Threshold Escalation Simulation"],
                    data_quality="FULL",
                    fusion_sources={"susceptibility": True, "rsf": True, "environment": True},
                    acknowledged=False,
                    status="ACTIVE",
                    escalated_from=escalated_from_id,
                    source="sih26001_demo",
                    affected_infrastructure=infra,
                    recommended_response="SIMULATION PROTOCOL: Verify Android authoritative receipt and siren actuation.",
                )
                self.active_alerts[demo_loc_key] = alert
                if loc_key not in self.active_alerts or getattr(self.active_alerts[loc_key], "source", None) == "sih26001_demo":
                    self.active_alerts[loc_key] = alert

                decision = "ESCALATED" if escalated_from_id else "CREATED"
                if escalated_from_id:
                    logger.info(
                        f"[DEMO_ALERT_ESCALATED] location={loc_name} from_id={escalated_from_id} "
                        f"to_id={alert_id} severity={sev}"
                    )
                else:
                    logger.info(
                        f"[DEMO_ALERT_CREATED] location={loc_name} alert_id={alert_id} severity={sev}"
                    )

                alert_to_dispatch = alert
                eval_response = AlertEvaluationResponse(
                    decision=decision,
                    reason=f"Authoritative demo {sev} alert created for {loc_name} ({alert.alert_id}).",
                    severity=sev,
                    alert=alert,
                )

        # Dispatch outside the lock
        if alert_to_dispatch is not None:
            alert_service.dispatch_alert(alert_to_dispatch)

        if eval_response is not None:
            return eval_response

        return AlertEvaluationResponse(
            decision="NO_ALERT",
            reason=f"Unrecognized demo severity: {severity}",
            severity="LOW",
            alert=None,
        )

    async def evaluate_fusion_async(self, fusion: Union[FusionResponse, Dict[str, Any]]) -> AlertEvaluationResponse:
        """Async-compatible wrapper for evaluate_fusion to prevent blocking the event loop."""
        import asyncio
        return await asyncio.to_thread(self.evaluate_fusion, fusion)

    def clear(self):
        """Clears in-memory active alerts and locks (primarily used in unit test isolation)."""
        with self._locks_lock:
            self.active_alerts.clear()
            self._location_locks.clear()


# Global singleton
alert_decision_service = AlertDecisionService()
