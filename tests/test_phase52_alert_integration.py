"""
Phase 5.2 — Alert Integration Test Suite

Verifies:
1. LOW risk score does not generate an emergency alert (NO_ALERT)
2. MODERATE risk score does not generate an emergency alert (WATCH)
3. HIGH risk score generates a warning alert (CREATED, severity="HIGH")
4. CRITICAL risk score generates an emergency alert (CREATED, severity="CRITICAL")
5. Repeated evaluation at same severity does not create duplicate alert (ALREADY_ACTIVE)
6. Escalation from HIGH to CRITICAL creates an escalated alert (ESCALATED, escalated_from)
7. Acknowledgement marks the alert as acknowledged (acknowledged=True, operator, timestamp)
8. Acknowledgement does not delete the alert from history
9. Alert preserves fusion risk_score
10. Alert preserves data_quality tier
11. Alert preserves fusion source availability flags
12. Existing alert_service remains functional (get_alarm_status, etc.)
13. Existing endpoints remain functional (/status, /recent, /acknowledge)
14. Missing or invalid fusion data does not generate false alerts
15. Alert drivers are extracted from fusion evidence contributions
16. Virtual alarm state reflects severity level
"""

import unittest
from datetime import datetime
from fastapi.testclient import TestClient

from main import app
from services.alert_service import alert_service
from services.alert_decision_service import alert_decision_service
from schemas.alert import AlertPayload
from schemas.risk_fusion import (
    FusionResponse,
    EvidenceContribution,
    DataQualityReport,
    ConflictFlag,
)


def make_mock_fusion(
    fused_score: float,
    fused_severity: str,
    location_name: str = "tawang",
    data_quality: str = "FULL",
    susceptibility_score: float = 75.0,
    rsf_score: float = 60.0,
    rainfall_1h: float = 25.0,
    rainfall_24h: float = 120.0,
) -> FusionResponse:
    return FusionResponse(
        location=location_name,
        timestamp=datetime.utcnow(),
        risk_score=fused_score,
        risk_level=fused_severity,
        evidence_contributions=[
            EvidenceContribution(
                source="rsf_early_warning",
                raw_score=rsf_score,
                weight=0.35,
                active_weight=0.35,
                weighted_contribution=rsf_score * 0.35,
                available=True,
                provenance="RSF_RECONSTRUCTED",
            ),
            EvidenceContribution(
                source="susceptibility",
                raw_score=susceptibility_score,
                weight=0.30,
                active_weight=0.30,
                weighted_contribution=susceptibility_score * 0.30,
                available=True,
                provenance="INDIA_DATASET_GPKG",
            ),
            EvidenceContribution(
                source="environmental",
                raw_score=rainfall_1h,
                weight=0.25,
                active_weight=0.25,
                weighted_contribution=rainfall_1h * 0.25,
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
            quality_tier=data_quality,
        ),
        explanation="Multi-source risk assessment summary.",
        operational_recommendation="Monitor slope stability.",
    )


class TestPhase52AlertIntegration(unittest.TestCase):
    def setUp(self):
        # Reset decision service in-memory state before each test
        alert_decision_service.reset()
        self.client = TestClient(app)

    # Test 1: LOW does not generate emergency alert
    def test_01_low_does_not_generate_emergency_alert(self):
        fusion = make_mock_fusion(fused_score=20.0, fused_severity="LOW", location_name="Guwahati")
        eval_resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(eval_resp.decision, "NO_ALERT")
        self.assertIsNone(eval_resp.alert)
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)

    # Test 2: MODERATE does not generate emergency alert (WATCH state)
    def test_02_moderate_does_not_generate_emergency_alert(self):
        fusion = make_mock_fusion(fused_score=45.0, fused_severity="MODERATE", location_name="Shillong")
        eval_resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(eval_resp.decision, "WATCH")
        # Should not create an emergency siren alert in alert_service
        self.assertIsNone(eval_resp.alert)
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)

    # Test 3: HIGH generates warning alert
    def test_03_high_generates_alert(self):
        fusion = make_mock_fusion(fused_score=68.5, fused_severity="HIGH", location_name="Shillong")
        eval_resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(eval_resp.decision, "CREATED")
        self.assertIsNotNone(eval_resp.alert)
        self.assertEqual(eval_resp.alert.severity, "HIGH")
        self.assertEqual(eval_resp.alert.status, "ACTIVE")
        self.assertIn("Shillong", str(eval_resp.alert.location))

        # Check in-memory active alerts
        active = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active), 1)
        self.assertEqual(active[0].alert_id, eval_resp.alert.alert_id)

    # Test 4: CRITICAL generates emergency alert
    def test_04_critical_generates_alert(self):
        fusion = make_mock_fusion(fused_score=88.0, fused_severity="CRITICAL", location_name="Tawang")
        eval_resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(eval_resp.decision, "CREATED")
        self.assertIsNotNone(eval_resp.alert)
        self.assertEqual(eval_resp.alert.severity, "CRITICAL")
        self.assertEqual(eval_resp.alert.status, "ACTIVE")

        # Virtual alarm should reflect CRITICAL_ALARM
        status = alert_service.get_alarm_status()
        self.assertEqual(status["current_alarm_state"], "CRITICAL_ALARM")

    # Test 5: Repeated HIGH does not create duplicate alert (ALREADY_ACTIVE)
    def test_05_repeated_high_does_not_create_duplicate_alert(self):
        fusion = make_mock_fusion(fused_score=70.0, fused_severity="HIGH", location_name="Tawang")
        resp1 = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(resp1.decision, "CREATED")
        first_alert_id = resp1.alert.alert_id

        # Second evaluation during same risk condition
        resp2 = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(resp2.decision, "ALREADY_ACTIVE")
        self.assertIsNotNone(resp2.alert)
        self.assertEqual(resp2.alert.alert_id, first_alert_id)

        # Active list must contain only 1 alert for Tawang
        active = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active), 1)

    # Test 6: HIGH to CRITICAL creates escalation
    def test_06_high_to_critical_creates_escalation(self):
        fusion_high = make_mock_fusion(fused_score=68.0, fused_severity="HIGH", location_name="Tawang")
        resp_high = alert_decision_service.evaluate_fusion(fusion_high)
        self.assertEqual(resp_high.decision, "CREATED")
        high_id = resp_high.alert.alert_id

        fusion_crit = make_mock_fusion(fused_score=89.0, fused_severity="CRITICAL", location_name="Tawang")
        resp_crit = alert_decision_service.evaluate_fusion(fusion_crit)
        self.assertEqual(resp_crit.decision, "ESCALATED")
        self.assertIsNotNone(resp_crit.alert)
        self.assertEqual(resp_crit.alert.severity, "CRITICAL")
        self.assertEqual(resp_crit.alert.escalated_from, high_id)

        # The new alert replaces high in active slot
        active = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active), 1)
        self.assertEqual(active[0].alert_id, resp_crit.alert.alert_id)

        # Both alerts exist in full history
        all_alerts = alert_decision_service.get_all_alerts()
        self.assertGreaterEqual(len(all_alerts), 2)

    # Test 7: ACK marks alert as acknowledged
    def test_07_ack_marks_alert_acknowledged(self):
        fusion = make_mock_fusion(fused_score=75.0, fused_severity="HIGH", location_name="Shillong")
        resp = alert_decision_service.evaluate_fusion(fusion)
        alert_id = resp.alert.alert_id

        ok = alert_decision_service.acknowledge_alert(alert_id, operator="Control Room Officer")
        self.assertTrue(ok)

        active = alert_decision_service.get_active_alerts()
        target = next((a for a in active if a.alert_id == alert_id), None)
        self.assertIsNotNone(target)
        self.assertTrue(target.acknowledged)
        self.assertEqual(target.acknowledged_by, "Control Room Officer")
        self.assertIsNotNone(target.acknowledged_at)

    # Test 8: ACK does not delete alert from history
    def test_08_ack_does_not_delete_alert(self):
        fusion = make_mock_fusion(fused_score=72.0, fused_severity="HIGH", location_name="Guwahati")
        resp = alert_decision_service.evaluate_fusion(fusion)
        alert_id = resp.alert.alert_id

        alert_decision_service.acknowledge_alert(alert_id, operator="Test Op")
        all_alerts = alert_decision_service.get_all_alerts()
        found = any(a.alert_id == alert_id for a in all_alerts)
        self.assertTrue(found)

    # Test 9: Alert preserves fusion risk score
    def test_09_alert_preserves_fusion_risk_score(self):
        fusion = make_mock_fusion(fused_score=82.75, fused_severity="CRITICAL", location_name="Tawang")
        resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(resp.alert.risk_score, 82.75)

    # Test 10: Alert preserves data quality
    def test_10_alert_preserves_data_quality(self):
        fusion = make_mock_fusion(
            fused_score=71.0,
            fused_severity="HIGH",
            location_name="Tawang",
            data_quality="DEGRADED",
        )
        resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertEqual(resp.alert.data_quality, "DEGRADED")

    # Test 11: Alert preserves source availability
    def test_11_alert_preserves_source_availability(self):
        fusion = make_mock_fusion(fused_score=85.0, fused_severity="CRITICAL", location_name="Shillong")
        resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertIsNotNone(resp.alert.fusion_sources)
        self.assertTrue(resp.alert.fusion_sources.get("susceptibility"))
        self.assertTrue(resp.alert.fusion_sources.get("rsf"))
        self.assertTrue(resp.alert.fusion_sources.get("environment"))

    # Test 12: Existing alert_service remains functional
    def test_12_existing_alert_service_remains_functional(self):
        status = alert_service.get_alarm_status()
        self.assertIn("current_alarm_state", status)
        self.assertIn("physical_esp32_connected", status)

        recent = alert_service.get_recent_alerts()
        self.assertIsInstance(recent, list)

    # Test 13: Existing endpoints remain functional
    def test_13_existing_endpoints_remain_functional(self):
        # 1. GET /api/v1/alerts/status
        resp_status = self.client.get("/api/v1/alerts/status")
        self.assertEqual(resp_status.status_code, 200)
        data = resp_status.json()
        self.assertIn("current_alarm_state", data)

        # 2. GET /api/v1/alerts/recent
        resp_recent = self.client.get("/api/v1/alerts/recent")
        self.assertEqual(resp_recent.status_code, 200)
        self.assertIsInstance(resp_recent.json(), list)

        # 3. GET /api/v1/alerts/active
        resp_active = self.client.get("/api/v1/alerts/active")
        self.assertEqual(resp_active.status_code, 200)
        self.assertIsInstance(resp_active.json(), list)

        # 4. POST /api/v1/alerts/acknowledge
        resp_ack = self.client.post("/api/v1/alerts/acknowledge?alert_id=NONEXISTENT")
        self.assertEqual(resp_ack.status_code, 200)

    # Test 14: No alert generated from missing/invalid data
    def test_14_no_alert_generated_from_missing_invalid_data(self):
        eval_resp = alert_decision_service.evaluate_fusion(None)
        self.assertEqual(eval_resp.decision, "NO_ALERT")
        self.assertIsNone(eval_resp.alert)

    # Test 15: Alert drivers come from fusion output
    def test_15_alert_drivers_come_from_fusion_output(self):
        fusion = make_mock_fusion(fused_score=78.0, fused_severity="HIGH", location_name="Tawang")
        resp = alert_decision_service.evaluate_fusion(fusion)
        self.assertIsNotNone(resp.alert.drivers)
        self.assertGreater(len(resp.alert.drivers), 0)
        driver_text = " ".join(resp.alert.drivers)
        self.assertIn("Terrain Susceptibility", driver_text)
        self.assertIn("RSF Pre-Failure Kinematic ML", driver_text)

    # Test 16: Virtual alarm state follows severity
    def test_16_virtual_alarm_state_follows_severity(self):
        # Trigger HIGH
        fusion_high = make_mock_fusion(fused_score=65.0, fused_severity="HIGH", location_name="Guwahati")
        alert_decision_service.evaluate_fusion(fusion_high)
        status = alert_service.get_alarm_status()
        self.assertEqual(status["current_alarm_state"], "HIGH_ALERT")

        # Trigger CRITICAL
        fusion_crit = make_mock_fusion(fused_score=92.0, fused_severity="CRITICAL", location_name="Tawang")
        alert_decision_service.evaluate_fusion(fusion_crit)
        status = alert_service.get_alarm_status()
        self.assertEqual(status["current_alarm_state"], "CRITICAL_ALARM")


if __name__ == "__main__":
    unittest.main()
