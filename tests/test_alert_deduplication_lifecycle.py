"""
Unit and integration tests verifying the SIXTH SENSE alert deduplication and lifecycle rules:
Criteria 8A to 8G:
8A. Repeated identical risk evaluations create only ONE active alert.
8B. Repeated identical evaluations do NOT send multiple FCM messages.
8C. Expired alerts are never dispatched through FCM.
8D. Normal risk evaluations produce no FCM.
8E. Demo Protocol HIGH ALERT creates exactly one demo alert and one FCM dispatch.
8F. Re-evaluating the same demo HIGH ALERT does not create another alert.
8G. A new materially different alert condition may create a new alert after previous resolves/expires.
"""

import unittest
from unittest.mock import patch, MagicMock
from datetime import datetime, timezone, timedelta

from schemas.alert import AlertPayload
from schemas.risk_fusion import FusionResponse, EvidenceContribution, DataQualityReport
from services.alert_service import alert_service
from services.alert_decision_service import alert_decision_service
from services.fcm_dispatcher import fcm_dispatcher


def make_test_fusion(
    score: float = 72.0,
    severity: str = "HIGH",
    location: str = "shillong",
    sources_present: int = 3,
    quality_tier: str = "FULL",
) -> FusionResponse:
    return FusionResponse(
        location=location,
        timestamp=datetime.now(timezone.utc).isoformat(),
        risk_score=score,
        risk_level=severity,
        evidence_contributions=[
            EvidenceContribution(
                source="susceptibility",
                raw_score=70.0,
                weight=0.3,
                active_weight=0.3,
                weighted_contribution=21.0,
                available=True,
                provenance=None,
            ),
            EvidenceContribution(
                source="rsf_early_warning",
                raw_score=65.0,
                weight=0.4,
                active_weight=0.4,
                weighted_contribution=26.0,
                available=True,
                provenance=None,
            ),
            EvidenceContribution(
                source="environmental",
                raw_score=80.0,
                weight=0.3,
                active_weight=0.3,
                weighted_contribution=24.0,
                available=True,
                provenance=None,
            ),
        ],
        conflicts=[],
        data_quality=DataQualityReport(
            sources_present=sources_present,
            sources_total=3,
            evidence_completeness=1.0 if sources_present >= 3 else 0.3,
            missing_sources=[],
            environmental_fields_present=sources_present,
            environmental_fields_total=7,
            quality_tier=quality_tier,
        ),
        explanation="Test fusion evaluation.",
        operational_recommendation="Standby",
        model_version="test-v1",
    )


class TestAlertDeduplicationLifecycle(unittest.TestCase):

    def setUp(self):
        alert_decision_service.reset()
        alert_service.client = None
        alert_service._connected = False

    def tearDown(self):
        alert_decision_service.reset()

    # -------------------------------------------------------------
    # 8A. Repeated identical evaluations create only ONE active alert
    # -------------------------------------------------------------
    def test_8a_repeated_identical_evaluations_create_only_one_active_alert(self):
        fusion = make_test_fusion(score=75.0, severity="HIGH", location="shillong")

        resp1 = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(resp1.decision, "CREATED")
        self.assertIsNotNone(resp1.alert)
        first_alert_id = resp1.alert.alert_id
        self.assertEqual(resp1.alert.status, "ACTIVE")
        self.assertIsNotNone(resp1.alert.expires_at)

        # Re-evaluate identical condition 5 times
        for _ in range(5):
            resp = alert_decision_service.evaluate_fusion(fusion)
            self.assertEqual(resp.decision, "ALREADY_ACTIVE")
            self.assertEqual(resp.alert.alert_id, first_alert_id)
            self.assertEqual(resp.alert.status, "ACTIVE")

        active_alerts = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active_alerts), 1)
        self.assertEqual(active_alerts[0].alert_id, first_alert_id)

    # -------------------------------------------------------------
    # 8B. Repeated identical evaluations do NOT send multiple FCM messages
    # -------------------------------------------------------------
    def test_8b_repeated_identical_evaluations_do_not_send_multiple_fcm(self):
        fusion = make_test_fusion(score=75.0, severity="HIGH", location="shillong")

        with patch.object(fcm_dispatcher, "dispatch_fcm_alert", return_value=True) as mock_fcm:
            # First evaluation creates alert and dispatches FCM
            resp1 = alert_decision_service.evaluate_fusion(fusion)
            self.assertEqual(resp1.decision, "CREATED")
            mock_fcm.assert_called_once_with(resp1.alert.alert_id)

            # Subsequent evaluations must NOT call FCM again
            for _ in range(5):
                resp = alert_decision_service.evaluate_fusion(fusion)
                self.assertEqual(resp.decision, "ALREADY_ACTIVE")

            # FCM call count MUST remain exactly 1
            self.assertEqual(mock_fcm.call_count, 1)

    # -------------------------------------------------------------
    # 8C. Expired alerts are never dispatched through FCM or MQTT
    # -------------------------------------------------------------
    def test_8c_expired_alerts_never_dispatched_fcm_or_mqtt(self):
        past_time = (datetime.now(timezone.utc) - timedelta(minutes=10)).isoformat()
        expired_alert = AlertPayload(
            alert_id="ALT-EXP-TEST-0001",
            location="Shillong",
            latitude=25.5788,
            longitude=91.8933,
            severity="HIGH",
            risk_score=80.0,
            message="Expired alert test message",
            timestamp=past_time,
            expires_at=past_time,
            status="ACTIVE",
            source="test",
            drivers=["Expired Driver"],
        )

        with patch.object(fcm_dispatcher, "dispatch_fcm_alert") as mock_fcm:
            dispatched = alert_service.dispatch_alert(expired_alert)
            self.assertFalse(dispatched)
            # FCM must never be called for an expired alert
            mock_fcm.assert_not_called()

    # -------------------------------------------------------------
    # 8D. Normal risk evaluations produce no FCM
    # -------------------------------------------------------------
    def test_8d_normal_risk_evaluations_produce_no_fcm(self):
        low_fusion = make_test_fusion(score=10.0, severity="LOW", location="guwahati")
        moderate_fusion = make_test_fusion(score=45.0, severity="MODERATE", location="guwahati")

        with patch.object(fcm_dispatcher, "dispatch_fcm_alert") as mock_fcm:
            resp_low = alert_decision_service.evaluate_fusion(low_fusion)
            self.assertEqual(resp_low.decision, "NO_ALERT")

            resp_mod = alert_decision_service.evaluate_fusion(moderate_fusion)
            self.assertEqual(resp_mod.decision, "WATCH")

            # Zero FCM messages dispatched for nominal/watch risk
            mock_fcm.assert_not_called()

    # -------------------------------------------------------------
    # 8E. Demo Protocol HIGH ALERT creates exactly one demo alert and one FCM dispatch
    # -------------------------------------------------------------
    def test_8e_demo_protocol_high_creates_exactly_one_alert_and_one_fcm(self):
        with patch.object(fcm_dispatcher, "dispatch_fcm_alert", return_value=True) as mock_fcm:
            resp = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
            self.assertEqual(resp.decision, "CREATED")
            self.assertIsNotNone(resp.alert)
            self.assertEqual(resp.alert.severity, "HIGH")
            self.assertEqual(resp.alert.source, "sih26001_demo")
            self.assertTrue(resp.alert.alert_id.startswith("ALT-DEMO-"))
            self.assertEqual(resp.alert.status, "ACTIVE")
            self.assertIsNotNone(resp.alert.expires_at)

            # Exactly one FCM push dispatched with the demo alert_id
            mock_fcm.assert_called_once_with(resp.alert.alert_id)

    # -------------------------------------------------------------
    # 8F. Re-evaluating the same demo HIGH ALERT does not create another alert or FCM
    # -------------------------------------------------------------
    def test_8f_reevaluating_same_demo_high_alert_deduplicates(self):
        with patch.object(fcm_dispatcher, "dispatch_fcm_alert", return_value=True) as mock_fcm:
            resp1 = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
            self.assertEqual(resp1.decision, "CREATED")
            demo_id = resp1.alert.alert_id

            # Second and third triggers of demo HIGH ALERT
            resp2 = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
            self.assertEqual(resp2.decision, "ALREADY_ACTIVE")
            self.assertEqual(resp2.alert.alert_id, demo_id)

            resp3 = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
            self.assertEqual(resp3.decision, "ALREADY_ACTIVE")
            self.assertEqual(resp3.alert.alert_id, demo_id)

            # Total FCM calls remains exactly 1 across all 3 triggers
            self.assertEqual(mock_fcm.call_count, 1)

    # -------------------------------------------------------------
    # 8G. Materially different condition creates new alert after resolution/escalation
    # -------------------------------------------------------------
    def test_8g_materially_different_condition_handling(self):
        # 1. Start with HIGH alert
        resp1 = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
        self.assertEqual(resp1.decision, "CREATED")
        high_id = resp1.alert.alert_id

        # 2. Escalate to CRITICAL -> produces escalated alert
        resp_crit = alert_decision_service.trigger_demo_alert(severity="CRITICAL", location="Shillong")
        self.assertEqual(resp_crit.decision, "ESCALATED")
        self.assertNotEqual(resp_crit.alert.alert_id, high_id)
        self.assertEqual(resp_crit.alert.escalated_from, high_id)

        # 3. Resolve alert via NORMAL
        resp_norm = alert_decision_service.trigger_demo_alert(severity="NORMAL", location="Shillong")
        self.assertEqual(resp_norm.decision, "RESOLVED")
        self.assertEqual(resp_norm.alert.status, "RESOLVED")

        # Active list must now be empty
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)

        # 4. Triggering a new demo alert after resolution successfully creates a new one
        resp_new = alert_decision_service.trigger_demo_alert(severity="HIGH", location="Shillong")
        self.assertEqual(resp_new.decision, "CREATED")
        self.assertNotEqual(resp_new.alert.alert_id, high_id)


if __name__ == "__main__":
    unittest.main()
