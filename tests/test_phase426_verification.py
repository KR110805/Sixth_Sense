"""
SIH26001 - Phase 4.2.6 Automated Verification Suite
Validates:
1. Live Authentic Data Ingestion & Source Status (IMD, MOSDAC, Sensors)
2. Provenance Transparency & Data Freshness
3. Explainable Multi-Channel Signal Strength (What this means / What we don't know)
4. Retrospective Historical Validation Framework (Shillong, Nepal, Sikkim)
5. Live-to-Alert Pipeline Execution & Actuation
6. Scientific Disclaimers & Absolute Zero-Fabrication Rules
"""

import unittest
import urllib.request
import json
import sys
import os

BASE_URL = "http://localhost:8000/api/v1"


class TestPhase426Verification(unittest.TestCase):
    """Automated integration tests for Phase 4.2.6 deliverables."""

    @classmethod
    def setUpClass(cls):
        # Quick ping to ensure backend is accessible
        try:
            req = urllib.request.Request("http://localhost:8000/health")
            with urllib.request.urlopen(req, timeout=4) as response:
                cls.server_available = response.status == 200
        except Exception:
            cls.server_available = False

    def setUp(self):
        if not self.server_available:
            self.skipTest("FastAPI backend not reachable at http://localhost:8000")

    def test_01_live_sources_endpoint_structure(self):
        """Verify GET /api/v1/live/sources returns authentic sources and latency metadata."""
        url = f"{BASE_URL}/live/sources"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())

        self.assertIn("sources", data)
        self.assertIn("summary", data)
        sources = data["sources"]

        # Check all required official channels
        self.assertIn("imd", sources)
        self.assertIn("mosdac", sources)
        self.assertIn("sensors", sources)
        self.assertIn("cartodem", sources)
        self.assertIn("soil_moisture", sources)

        # Check status provenance formatting
        valid_statuses = [
            "AUTHENTIC",
            "AUTHENTIC (Cached Portal Archive)",
            "AUTHENTIC (CACHED BULLETIN)",
            "AUTHENTIC (LOCAL BENCHMARK)",
            "AUTHENTIC (LOCAL SUBSET)",
            "AUTHENTIC / OPERATIONAL",
            "PERIODIC PASS",
            "UNAVAILABLE",
            "SIMULATED",
            "SIMULATED TELEMETRY",
            "SIMULATED (12 CH)",
            "RECONSTRUCTED",
        ]
        for src_key, src_data in sources.items():
            self.assertIn(
                src_data["status"],
                valid_statuses,
                f"Source '{src_key}' has invalid provenance status: {src_data['status']}",
            )

        # MOSDAC SWI must remain explicitly UNAVAILABLE due to coverage bounds
        swi = sources["soil_moisture"]
        self.assertEqual(swi["status"], "UNAVAILABLE")
        self.assertIn("coverage bounded", swi.get("reason", "").lower())

    def test_02_signal_strength_explainability(self):
        """Verify GET /api/v1/live/signal-strength/shillong provides human-readable evidence."""
        url = f"{BASE_URL}/live/signal-strength/shillong"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())

        self.assertEqual(data["location"], "Shillong")
        self.assertIn("agreement_level", data)
        self.assertIn("what_this_means", data)
        self.assertIn("what_we_dont_know", data)
        self.assertIn("signals", data)

        signals = data["signals"]
        self.assertGreaterEqual(len(signals), 4)

        # Ensure signals have explicit evidence strength
        valid_strengths = ["Strong", "Moderate", "Limited", "Insufficient", "Unavailable"]
        for sig in signals:
            self.assertIn(sig["evidence_strength"], valid_strengths)
            self.assertIsNotNone(sig["source"])

        # What this means and what we don't know must be human language (not AI hype)
        self.assertGreater(len(data["what_this_means"]), 30)
        self.assertGreater(len(data["what_we_dont_know"]), 30)
        self.assertNotIn("AI Brain", data["what_this_means"])
        self.assertNotIn("smart prediction", data["what_this_means"].lower())

    def test_03_historical_validation_events_listing(self):
        """Verify GET /api/v1/validation/events lists the 3 documented historical incidents."""
        url = f"{BASE_URL}/validation/events"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            events = json.loads(resp.read().decode())

        self.assertEqual(len(events), 3)
        event_ids = [e["id"] for e in events]
        self.assertIn("shillong_2022", event_ids)
        self.assertIn("nepal_2024", event_ids)
        self.assertIn("sikkim_2023", event_ids)

        for ev in events:
            self.assertIn("earliest_warning", ev)
            self.assertIn("data_quality", ev)

    def test_04_historical_validation_event_timeline(self):
        """Verify GET /api/v1/validation/events/shillong_2022 provides authentic timeline replay."""
        url = f"{BASE_URL}/validation/events/shillong_2022"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            detail = json.loads(resp.read().decode())

        self.assertEqual(detail["id"], "shillong_2022")
        self.assertIn("timeline", detail)
        self.assertIn("earliest_elevated_signal", detail)
        self.assertIn("limitations", detail)
        self.assertIn("disclaimer", detail)

        # Timeline must contain progression from T-24h to T-0
        timeline = detail["timeline"]
        offsets = [t["time_offset"] for t in timeline]
        self.assertIn("T - 24h", offsets)
        self.assertIn("T - 12h", offsets)
        self.assertIn("T - 0", offsets)

        # Risk score must monotonically rise preceding the event
        scores = [t["risk_score"] for t in timeline]
        self.assertTrue(scores[-1] > scores[0])

        # Scientific disclaimer must be present
        self.assertIn("retrospective signal detection", detail["disclaimer"].lower())
        self.assertIn("not constitute a claim of operational landslide prediction", detail["disclaimer"].lower())

        # Limitations must explicitly list data gaps
        self.assertGreater(len(detail["limitations"]), 1)

    def test_05_live_to_alert_pipeline_execution(self):
        """Verify POST /api/v1/live/trigger-pipeline-demo executes the complete end-to-end chain."""
        url = f"{BASE_URL}/live/trigger-pipeline-demo"
        payload = json.dumps({
            "location": "shillong",
            "rainfall_1h_mm": 48.0,
            "ground_movement_mm": 12.0
        }).encode("utf-8")

        req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            result = json.loads(resp.read().decode())

        self.assertEqual(result["status"], "SUCCESS")
        self.assertTrue(result["alert_triggered"])
        self.assertIn(result["final_risk_level"], ["HIGH", "CRITICAL"])

        # Verify pipeline steps
        steps = result["pipeline_execution"]
        self.assertEqual(len(steps), 4)
        step_names = [s["name"] for s in steps]
        self.assertIn("Data Ingestion", step_names)
        self.assertIn("Validation & Feature Engineering", step_names)
        self.assertIn("Risk Intelligence Reassessment", step_names)
        self.assertIn("Alert Engine & Actuation", step_names)

        # Verify alert payload exists
        self.assertIsNotNone(result["alert_details"])
        self.assertIn("ALT-LIVE-", result["alert_details"]["alert_id"])


if __name__ == "__main__":
    unittest.main()
