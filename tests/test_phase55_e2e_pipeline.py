"""
Phase 5.5 — Deterministic End-to-End Pipeline Verification Test Suite
Section 24: End-to-End Pipeline & Alert Lifecycle Validation

Validates the full 8-step lifecycle:
Step 1: Normal conditions (Low risk <= 20) -> NO_ALERT, nominal state
Step 2: Moderate conditions (Risk 21-50) -> WATCH state, advisory explanation, no siren
Step 3: Elevated conditions (Risk 51-75) -> WARNING alert (HIGH severity), audio warning
Step 4: Critical conditions (Risk 76-100) -> CRITICAL alert (ESCALATED), siren active
Step 5: Silence action -> Siren stopped (is_muted=True), alert remains active (acknowledged=False)
Step 6: Acknowledgement action -> Operator identity recorded, timestamp set, status updated
Step 7: Mobile sync -> Alert payload matches Android AlertDto schema (structured location, top_drivers, recommended_action, etc.)
Step 8: Return to normal -> Risk drops <= 20, alert marked RESOLVED, alarm state resets to NORMAL
"""

import unittest
from datetime import datetime, timezone
from fastapi.testclient import TestClient

from main import app
from services.alert_service import alert_service
from services.alert_decision_service import alert_decision_service
from schemas.risk_fusion import (
    FusionResponse,
    EvidenceContribution,
    DataQualityReport,
)


def create_fusion_payload(
    risk_score: float,
    risk_level: str,
    location: str = "Tawang",
    data_quality: str = "FULL",
) -> FusionResponse:
    """Helper to build a deterministic multi-source fusion response."""
    return FusionResponse(
        location=location,
        timestamp=datetime.now(timezone.utc),
        risk_score=risk_score,
        risk_level=risk_level,
        evidence_contributions=[
            EvidenceContribution(
                source="susceptibility",
                raw_score=min(100.0, risk_score * 0.9),
                weight=0.30,
                active_weight=0.30,
                weighted_contribution=min(100.0, risk_score * 0.9) * 0.30,
                available=True,
                provenance="INDIA_DATASET_GPKG",
            ),
            EvidenceContribution(
                source="rsf_early_warning",
                raw_score=min(100.0, risk_score * 1.05),
                weight=0.40,
                active_weight=0.40,
                weighted_contribution=min(100.0, risk_score * 1.05) * 0.40,
                available=True,
                provenance="RSF_RECONSTRUCTED",
            ),
            EvidenceContribution(
                source="environmental",
                raw_score=min(100.0, risk_score * 0.8),
                weight=0.30,
                active_weight=0.30,
                weighted_contribution=min(100.0, risk_score * 0.8) * 0.30,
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
        explanation=f"Fusion risk score is {risk_score:.1f}/100 categorized as {risk_level}.",
        operational_recommendation=f"Operational protocol for {risk_level} severity.",
    )


class TestPhase55E2EPipeline(unittest.TestCase):
    def setUp(self):
        alert_decision_service.reset()
        alert_service.active_alert = None
        alert_service.recent_alerts.clear()
        alert_service.is_muted = False
        alert_service.current_alarm_state = "NORMAL"
        self.client = TestClient(app)

    def test_full_8_step_lifecycle_e2e(self):
        """Validates all 8 steps of Section 24 in sequential order."""
        # -------------------------------------------------------------
        # STEP 1: Normal conditions
        # -------------------------------------------------------------
        normal_fusion = create_fusion_payload(risk_score=14.5, risk_level="LOW", location="Tawang")
        resp1 = self.client.post("/api/v1/alerts/evaluate", json=normal_fusion.model_dump(mode="json"))
        self.assertEqual(resp1.status_code, 200)
        data1 = resp1.json()
        self.assertEqual(data1["decision"], "NO_ALERT")
        self.assertEqual(data1["severity"], "LOW")
        self.assertIsNone(data1["alert"])
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)
        self.assertEqual(alert_service.current_alarm_state, "NORMAL")

        # -------------------------------------------------------------
        # STEP 2: Moderate conditions (Watch state)
        # -------------------------------------------------------------
        mod_fusion = create_fusion_payload(risk_score=38.0, risk_level="MODERATE", location="Tawang")
        resp2 = self.client.post("/api/v1/alerts/evaluate", json=mod_fusion.model_dump(mode="json"))
        self.assertEqual(resp2.status_code, 200)
        data2 = resp2.json()
        self.assertEqual(data2["decision"], "WATCH")
        self.assertEqual(data2["severity"], "MODERATE")
        self.assertIsNone(data2["alert"])
        self.assertIn("WATCH", data2["reason"])
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)
        self.assertNotEqual(alert_service.current_alarm_state, "CRITICAL_ALARM")

        # -------------------------------------------------------------
        # STEP 3: Elevated conditions (Warning threshold crossed, HIGH)
        # -------------------------------------------------------------
        elev_fusion = create_fusion_payload(risk_score=68.0, risk_level="HIGH", location="Tawang")
        resp3 = self.client.post("/api/v1/alerts/evaluate", json=elev_fusion.model_dump(mode="json"))
        self.assertEqual(resp3.status_code, 200)
        data3 = resp3.json()
        self.assertEqual(data3["decision"], "CREATED")
        self.assertEqual(data3["severity"], "HIGH")
        alert3 = data3["alert"]
        self.assertIsNotNone(alert3)
        self.assertEqual(alert3["severity"], "HIGH")
        self.assertEqual(alert3["status"], "ACTIVE")
        self.assertFalse(alert3["acknowledged"])
        self.assertEqual(alert_service.current_alarm_state, "HIGH_ALERT")
        high_alert_id = alert3["alert_id"]

        # -------------------------------------------------------------
        # STEP 4: Critical conditions (Escalation to CRITICAL / Siren active)
        # -------------------------------------------------------------
        crit_fusion = create_fusion_payload(risk_score=88.5, risk_level="CRITICAL", location="Tawang")
        resp4 = self.client.post("/api/v1/alerts/evaluate", json=crit_fusion.model_dump(mode="json"))
        self.assertEqual(resp4.status_code, 200)
        data4 = resp4.json()
        self.assertEqual(data4["decision"], "ESCALATED")
        self.assertEqual(data4["severity"], "CRITICAL")
        alert4 = data4["alert"]
        self.assertIsNotNone(alert4)
        self.assertEqual(alert4["severity"], "CRITICAL")
        self.assertEqual(alert4["status"], "ACTIVE")
        self.assertEqual(alert4["escalated_from"], high_alert_id)
        self.assertEqual(alert_service.current_alarm_state, "CRITICAL_ALARM")
        self.assertFalse(alert_service.is_muted)
        crit_alert_id = alert4["alert_id"]

        # -------------------------------------------------------------
        # STEP 5: Silence action (Audio stops, alert remains active)
        # -------------------------------------------------------------
        resp5 = self.client.post("/api/v1/alerts/silence")
        self.assertEqual(resp5.status_code, 200)
        data5 = resp5.json()
        self.assertEqual(data5["status"], "SILENCED")
        self.assertTrue(data5["is_muted"])
        # Verify alert itself remains ACTIVE and unacknowledged
        active_list = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active_list), 1)
        self.assertEqual(active_list[0].alert_id, crit_alert_id)
        self.assertFalse(active_list[0].acknowledged)

        # -------------------------------------------------------------
        # STEP 6: Acknowledgement action
        # -------------------------------------------------------------
        ack_payload = {
            "alert_id": crit_alert_id,
            "acknowledged_by": "SEOC Operator NER-01",
            "notes": "Evacuation teams deployed to Tawang sector.",
        }
        resp6 = self.client.post(f"/api/v1/alerts/{crit_alert_id}/ack", json=ack_payload)
        self.assertEqual(resp6.status_code, 200)
        data6 = resp6.json()
        self.assertEqual(data6["status"], "ACKNOWLEDGED")

        # Verify active alert is marked acknowledged with operator identity and timestamp
        active_after_ack = alert_decision_service.get_active_alerts()
        self.assertEqual(len(active_after_ack), 1)
        self.assertTrue(active_after_ack[0].acknowledged)
        self.assertEqual(active_after_ack[0].acknowledged_by, "SEOC Operator NER-01")
        self.assertIsNotNone(active_after_ack[0].acknowledged_at)

        # -------------------------------------------------------------
        # STEP 7: Mobile Sync Contract Verification
        # -------------------------------------------------------------
        resp7 = self.client.get("/api/v1/alerts/active")
        self.assertEqual(resp7.status_code, 200)
        active_alerts_json = resp7.json()
        self.assertGreaterEqual(len(active_alerts_json), 1)
        m_alert = active_alerts_json[0]

        # Verify all required Android AlertDto fields exist and have correct types
        self.assertIn("alert_id", m_alert)
        self.assertIn("title", m_alert)
        self.assertIn("message", m_alert)
        self.assertIn("severity", m_alert)
        self.assertIn("timestamp", m_alert)
        self.assertIn("status", m_alert)
        self.assertIn("acknowledged", m_alert)

        # Wire fields for Android parity
        self.assertIn("event_type", m_alert)
        self.assertIn("issued_at", m_alert)
        self.assertIn("expires_at", m_alert)
        self.assertIn("top_drivers", m_alert)
        self.assertIsInstance(m_alert["top_drivers"], list)
        self.assertIn("recommended_action", m_alert)
        self.assertIn("affected_assets", m_alert)
        self.assertIsInstance(m_alert["affected_assets"], list)
        self.assertIn("requires_ack", m_alert)

        # Structured location verification for Android
        self.assertIsInstance(m_alert["location"], dict)
        self.assertIn("name", m_alert["location"])
        self.assertIn("latitude", m_alert["location"])
        self.assertIn("longitude", m_alert["location"])
        self.assertEqual(m_alert["location"]["name"], "Tawang")

        # -------------------------------------------------------------
        # STEP 8: Return to normal (Risk drops <= 20)
        # -------------------------------------------------------------
        recovery_fusion = create_fusion_payload(risk_score=12.0, risk_level="LOW", location="Tawang")
        resp8 = self.client.post("/api/v1/alerts/evaluate", json=recovery_fusion.model_dump(mode="json"))
        self.assertEqual(resp8.status_code, 200)
        data8 = resp8.json()
        self.assertEqual(data8["decision"], "RESOLVED")
        self.assertEqual(data8["severity"], "LOW")
        self.assertEqual(data8["alert"]["status"], "RESOLVED")

        # Active registry should now be clear of active alerts for Tawang
        self.assertEqual(len(alert_decision_service.get_active_alerts()), 0)
        self.assertEqual(alert_service.current_alarm_state, "NORMAL")
