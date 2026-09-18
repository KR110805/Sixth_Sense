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
from datetime import datetime, timezone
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

    def reset(self):
        """Reset in-memory active alerts and state (useful for test isolation)."""
        self.active_alerts.clear()
        alert_service.active_alert = None
        alert_service.recent_alerts.clear()
        alert_service.current_alarm_state = "IDLE"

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

        # Check existing active alert for this location
        existing_active = self.active_alerts.get(loc_key)
        if existing_active and existing_active.status != "ACTIVE":
            existing_active = None

        # -------------------------------------------------------------
        # POLICY 1: LOW RISK -> No alert (resolves existing active alert)
        # -------------------------------------------------------------
        if severity == "LOW":
            if existing_active:
                existing_active.status = "RESOLVED"
                del self.active_alerts[loc_key]
                logger.info(f"Resolved active alert {existing_active.alert_id} for {loc_name} (risk dropped to LOW).")
                # Reset alarm state if no other active critical/high alerts
                if not any(a.severity in ["HIGH", "CRITICAL"] for a in self.active_alerts.values()):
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
                existing_active.status = "RESOLVED"
                del self.active_alerts[loc_key]
                logger.info(f"Resolved active alert {existing_active.alert_id} for {loc_name} (risk dropped to MODERATE).")
                if not any(a.severity in ["HIGH", "CRITICAL"] for a in self.active_alerts.values()):
                    alert_service.current_alarm_state = "WARNING"
                return AlertEvaluationResponse(
                    decision="RESOLVED",
                    reason=f"Risk level dropped to MODERATE ({risk_score:.1f}/100). Emergency alert resolved to WATCH state.",
                    severity="MODERATE",
                    alert=existing_active,
                )
            # Standalone moderate is a watch state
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
            # DEDUPLICATION CHECK
            if existing_active and existing_active.severity == severity:
                # Same active severity already running -> deduplicate
                return AlertEvaluationResponse(
                    decision="ALREADY_ACTIVE",
                    reason=f"Active {severity} alert already exists for {loc_name} ({existing_active.alert_id}). Deduplicated.",
                    severity=severity,
                    alert=existing_active,
                )

            # ESCALATION CHECK: HIGH -> CRITICAL
            escalated_from_id = None
            if existing_active and existing_active.severity == "HIGH" and severity == "CRITICAL":
                existing_active.status = "ESCALATED"
                escalated_from_id = existing_active.alert_id
                logger.warning(f"Escalating alert for {loc_name} from HIGH ({existing_active.alert_id}) to CRITICAL.")

            import uuid
            # Create new AlertPayload with timestamp and random suffix to ensure unique IDs even in sub-ms executions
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

            alert = AlertPayload(
                alert_id=alert_id,
                location=loc_name,
                latitude=lat,
                longitude=lon,
                severity=severity,
                risk_score=risk_score,
                timestamp=now_iso,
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

            # Store in active map
            self.active_alerts[loc_key] = alert

            # Dispatch via AlertService (MQTT + Virtual Alarm state + recent_alerts)
            alert_service.dispatch_alert(alert)

            decision = "ESCALATED" if escalated_from_id else "CREATED"
            reason = (
                f"Alert escalated from HIGH ({escalated_from_id}) to CRITICAL for {loc_name} ({risk_score:.1f}/100)."
                if escalated_from_id
                else f"New {severity} alert created for {loc_name} ({risk_score:.1f}/100)."
            )

            return AlertEvaluationResponse(
                decision=decision,
                reason=reason,
                severity=severity,
                alert=alert,
            )

        return AlertEvaluationResponse(
            decision="NO_ALERT",
            reason=f"Unrecognized severity: {severity}",
            severity=severity,
            alert=None,
        )

    def get_active_alerts(self) -> List[AlertPayload]:
        """Returns list of all currently active (un-resolved) alerts."""
        return [a for a in self.active_alerts.values() if a.status == "ACTIVE"]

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

    def clear(self):
        """Clears in-memory active alerts (primarily used in unit test isolation)."""
        self.active_alerts.clear()


# Global singleton
alert_decision_service = AlertDecisionService()
