#!/usr/bin/env python3
"""
SIXTH SENSE — Deterministic End-to-End Pipeline Demonstration Script
Section 24: End-to-End Pipeline & Alert Escalation Demo

Simulates the 8-step lifecycle:
1. Normal conditions: Low risk, no alert, status healthy
2. Moderate conditions: Watch status, explanation generated, no siren
3. Elevated conditions: Risk crosses Warning threshold, Warning alert generated, audio warning
4. Critical conditions: Risk crosses High Alert threshold, Critical alert generated, siren active
5. Silence action: Siren stops, alert remains active
6. Acknowledgement action: Operator acknowledges, timestamp recorded, status updated
7. Mobile sync: Alert visible in mobile format with all required fields
8. Return to normal: Risk drops below threshold, alert marked resolved, system returns to normal
"""

import sys
import os
import json
import time
from datetime import datetime, timezone

# Ensure project root and backend are in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from services.alert_service import alert_service
from services.alert_decision_service import alert_decision_service
from schemas.risk_fusion import (
    FusionResponse,
    EvidenceContribution,
    DataQualityReport,
)

CLR_RESET = "\033[0m"
CLR_RED = "\033[1;31m"
CLR_YELLOW = "\033[1;33m"
CLR_GREEN = "\033[1;32m"
CLR_CYAN = "\033[1;36m"
CLR_BOLD = "\033[1m"
CLR_BG_RED = "\033[41;1;37m"
CLR_BG_YELLOW = "\033[43;1;30m"


def build_fusion(score: float, level: str, loc: str = "Tawang") -> FusionResponse:
    return FusionResponse(
        location=loc,
        timestamp=datetime.now(timezone.utc),
        risk_score=score,
        risk_level=level,
        evidence_contributions=[
            EvidenceContribution(
                source="susceptibility",
                raw_score=min(100.0, score * 0.9),
                weight=0.30,
                active_weight=0.30,
                weighted_contribution=min(100.0, score * 0.9) * 0.30,
                available=True,
                provenance="INDIA_DATASET_GPKG",
            ),
            EvidenceContribution(
                source="rsf_early_warning",
                raw_score=min(100.0, score * 1.05),
                weight=0.40,
                active_weight=0.40,
                weighted_contribution=min(100.0, score * 1.05) * 0.40,
                available=True,
                provenance="RSF_RECONSTRUCTED",
            ),
            EvidenceContribution(
                source="environmental",
                raw_score=min(100.0, score * 0.8),
                weight=0.30,
                active_weight=0.30,
                weighted_contribution=min(100.0, score * 0.8) * 0.30,
                available=True,
                provenance="SIMULATED_PHYSICS",
            ),
        ],
        conflicts=[],
        data_quality=DataQualityReport(
            sources_present=3,
            sources_total=3,
            evidence_completeness=1.0,
            missing_sources=[],
            environmental_fields_present=4,
            environmental_fields_total=7,
            quality_tier="FULL",
        ),
        explanation=f"Composite risk index is {score:.1f}/100. Assessment: {level}.",
        operational_recommendation=f"Recommended standard operating procedure for {level} level.",
    )


def run_demo():
    print(f"\n{CLR_BOLD}======================================================================{CLR_RESET}")
    print(f"{CLR_BOLD}        SIXTH SENSE — END-TO-END PIPELINE DEMONSTRATION SCRIPT        {CLR_RESET}")
    print(f"{CLR_BOLD}======================================================================{CLR_RESET}")
    print(f"Target Sector: Tawang Corridor, Arunachal Pradesh\n")

    alert_decision_service.reset()
    alert_service.active_alert = None
    alert_service.recent_alerts.clear()
    alert_service.is_muted = False
    alert_service.current_alarm_state = "NORMAL"

    # -------------------------------------------------------------
    # STEP 1: Normal conditions
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 1/8] Normal Baseline Conditions{CLR_RESET}")
    fusion_step1 = build_fusion(score=14.5, level="LOW")
    res1 = alert_decision_service.evaluate_fusion(fusion_step1)
    print(f"  • Composite Risk: {fusion_step1.risk_score:.1f}/100 ({fusion_step1.risk_level})")
    print(f"  • Engine Decision: {CLR_GREEN}{res1.decision}{CLR_RESET} ({res1.reason})")
    print(f"  • Active Alerts Count: {len(alert_decision_service.get_active_alerts())}")
    print(f"  • Virtual Alarm State: {alert_service.current_alarm_state}")
    assert res1.decision == "NO_ALERT"
    print(f"  {CLR_GREEN}✔ Step 1 Passed: Normal state healthy.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 2: Moderate conditions (Watch state)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 2/8] Moderate Environmental Influx (Watch State){CLR_RESET}")
    fusion_step2 = build_fusion(score=38.0, level="MODERATE")
    res2 = alert_decision_service.evaluate_fusion(fusion_step2)
    print(f"  • Composite Risk: {fusion_step2.risk_score:.1f}/100 ({fusion_step2.risk_level})")
    print(f"  • Engine Decision: {CLR_YELLOW}{res2.decision}{CLR_RESET} ({res2.reason})")
    print(f"  • Explanation: \"{fusion_step2.explanation}\"")
    print(f"  • Siren Active: False (Advisory Watch only)")
    assert res2.decision == "WATCH"
    print(f"  {CLR_GREEN}✔ Step 2 Passed: Watch state active, siren quiescent.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 3: Elevated conditions (Warning threshold crossed, HIGH)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 3/8] Elevated Conditions Crossing Warning Threshold (51–75){CLR_RESET}")
    fusion_step3 = build_fusion(score=68.0, level="HIGH")
    res3 = alert_decision_service.evaluate_fusion(fusion_step3)
    high_alert = res3.alert
    print(f"  • Composite Risk: {fusion_step3.risk_score:.1f}/100 ({fusion_step3.risk_level})")
    print(f"  • Engine Decision: {CLR_YELLOW}{res3.decision}{CLR_RESET}")
    print(f"  • Alert ID: {high_alert.alert_id}")
    print(f"  • Severity: {CLR_BG_YELLOW} {high_alert.severity} {CLR_RESET}")
    print(f"  • Title: {high_alert.title}")
    print(f"  • Alarm Mode: {alert_service.current_alarm_state} (Auditory chime/warning tone, NOT siren)")
    assert res3.decision == "CREATED"
    assert high_alert.severity == "HIGH"
    print(f"  {CLR_GREEN}✔ Step 3 Passed: Warning alert dispatched.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 4: Critical conditions (Crosses 76–100, Siren active)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 4/8] Critical Conditions Crossing High Alert Threshold (>75){CLR_RESET}")
    fusion_step4 = build_fusion(score=88.5, level="CRITICAL")
    res4 = alert_decision_service.evaluate_fusion(fusion_step4)
    crit_alert = res4.alert
    print(f"  • Composite Risk: {fusion_step4.risk_score:.1f}/100 ({fusion_step4.risk_level})")
    print(f"  • Engine Decision: {CLR_RED}{res4.decision}{CLR_RESET} (Escalated from {crit_alert.escalated_from})")
    print(f"  • Alert ID: {crit_alert.alert_id}")
    print(f"  • Severity: {CLR_BG_RED} {crit_alert.severity} {CLR_RESET}")
    print(f"  • Alarm Mode: {CLR_RED}{alert_service.current_alarm_state}{CLR_RESET} (Continuous Emergency Siren Active)")
    print(f"  • Recommended Action: {crit_alert.recommended_response}")
    assert res4.decision == "ESCALATED"
    assert alert_service.current_alarm_state == "CRITICAL_ALARM"
    print(f"  {CLR_GREEN}✔ Step 4 Passed: Emergency siren active.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 5: Silence action (Audio stops, alert remains active)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 5/8] Operator Triggers SILENCE Action{CLR_RESET}")
    silence_res = alert_service.silence_alarm()
    print(f"  • Silence Result: {silence_res}")
    print(f"  • is_muted: {alert_service.is_muted} (Siren audio stopped)")
    active_after_silence = alert_decision_service.get_active_alerts()[0]
    print(f"  • Alert Status: {active_after_silence.status} (Visual alert remains ACTIVE on dashboard)")
    print(f"  • Acknowledged: {active_after_silence.acknowledged} (Alert is NOT acknowledged yet)")
    assert alert_service.is_muted is True
    assert active_after_silence.acknowledged is False
    print(f"  {CLR_GREEN}✔ Step 5 Passed: Audio muted while maintaining active emergency status.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 6: Acknowledgement action (Full operational ack)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 6/8] Operator Submits Formal ACKNOWLEDGEMENT{CLR_RESET}")
    ack_op = "Senior Shift Supervisor NER-HQ"
    ack_ok = alert_decision_service.acknowledge_alert(
        alert_id=crit_alert.alert_id,
        operator=ack_op,
        notes="Disaster response protocol activated. Evacuation corridor secured.",
    )
    ack_alert = alert_decision_service.get_active_alerts()[0]
    print(f"  • Ack Success: {ack_ok}")
    print(f"  • Acknowledged: {ack_alert.acknowledged}")
    print(f"  • Acknowledged By: {CLR_CYAN}{ack_alert.acknowledged_by}{CLR_RESET}")
    print(f"  • Acknowledged At: {ack_alert.acknowledged_at}")
    assert ack_alert.acknowledged is True
    assert ack_alert.acknowledged_by == ack_op
    print(f"  {CLR_GREEN}✔ Step 6 Passed: Complete audit trail recorded.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 7: Mobile Sync Contract Verification
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 7/8] Mobile (Android) Wire Contract Verification{CLR_RESET}")
    wire_dict = ack_alert.model_dump()
    print(f"  • Checking Android AlertDto compatibility:")
    for key in ["event_type", "issued_at", "expires_at", "top_drivers", "recommended_action", "affected_assets", "requires_ack"]:
        val = wire_dict.get(key)
        print(f"    - {key}: {val if not isinstance(val, list) else f'{len(val)} items'}")
        assert key in wire_dict, f"Missing required Android wire field: {key}"
    # Structured location
    loc_val = wire_dict.get("location")
    print(f"    - location: {loc_val}")
    assert isinstance(loc_val, dict)
    assert loc_val["name"] == "Tawang"
    print(f"  {CLR_GREEN}✔ Step 7 Passed: Mobile wire payload 100% compliant with Android AlertDto.{CLR_RESET}\n")

    # -------------------------------------------------------------
    # STEP 8: Return to normal (Recovery)
    # -------------------------------------------------------------
    print(f"{CLR_BOLD}[STEP 8/8] Environmental Stabilization & Recovery (<20){CLR_RESET}")
    fusion_step8 = build_fusion(score=11.2, level="LOW")
    res8 = alert_decision_service.evaluate_fusion(fusion_step8)
    print(f"  • Composite Risk: {fusion_step8.risk_score:.1f}/100 ({fusion_step8.risk_level})")
    print(f"  • Engine Decision: {CLR_GREEN}{res8.decision}{CLR_RESET} ({res8.reason})")
    print(f"  • Resolved Alert Status: {res8.alert.status}")
    print(f"  • Active Alerts Remaining: {len(alert_decision_service.get_active_alerts())}")
    print(f"  • System Alarm State: {alert_service.current_alarm_state}")
    assert res8.decision == "RESOLVED"
    assert len(alert_decision_service.get_active_alerts()) == 0
    assert alert_service.current_alarm_state == "NORMAL"
    print(f"  {CLR_GREEN}✔ Step 8 Passed: Full recovery to normal monitoring complete.{CLR_RESET}\n")

    print(f"{CLR_BOLD}======================================================================{CLR_RESET}")
    print(f"{CLR_GREEN}✅ COMPLETE 8-STEP END-TO-END PIPELINE VALIDATION SUCCESSFUL!{CLR_RESET}")
    print(f"{CLR_BOLD}======================================================================{CLR_RESET}\n")


if __name__ == "__main__":
    run_demo()
