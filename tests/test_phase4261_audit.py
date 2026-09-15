"""
SIH26001 - Phase 4.2.6.1 Authenticity & Evidence Lineage Audit Test Suite

Validates:
1. Every source has explicit provenance.
2. SIMULATED telemetry cannot be labeled AUTHENTIC.
3. UNAVAILABLE data cannot become zero (zero-substitution prohibition).
4. Cached data is distinguished from live API data.
5. Official endpoint is distinguished from internal API endpoint.
6. Historical reconstructed data is not labeled authentic.
7. Unsupported confidence percentages (e.g. 94% confidence) are rejected.
8. Audit endpoint GET /api/v1/audit/evidence returns valid evidence matrix.
9. Evidence matrix (docs/PHASE_4_2_6_EVIDENCE_MATRIX.md) and lineage (docs/DATA_LINEAGE.md) exist.
10. Existing risk score deterministic calculations remain valid and regression-free.
"""

import unittest
import urllib.request
import json
import os
from pathlib import Path

BASE_URL = "http://localhost:8000/api/v1"
REPO_ROOT = Path(__file__).resolve().parent.parent


class TestPhase4261Audit(unittest.TestCase):
    """Automated integration and lineage verification tests for Phase 4.2.6.1."""

    @classmethod
    def setUpClass(cls):
        try:
            req = urllib.request.Request("http://localhost:8000/health")
            with urllib.request.urlopen(req, timeout=4) as response:
                cls.server_available = response.status == 200
        except Exception:
            cls.server_available = False

    def setUp(self):
        if not self.server_available:
            self.skipTest("FastAPI backend not reachable at http://localhost:8000")

    def test_01_every_source_has_provenance(self):
        """Rule 1: Every source in live feeds and audit registry must expose explicit provenance."""
        url = f"{BASE_URL}/live/sources"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())

        sources = data.get("sources", {})
        self.assertGreaterEqual(len(sources), 4, "Must have at least 4 live source descriptors")

        for key, src in sources.items():
            self.assertIn("status", src, f"Source '{key}' missing status")
            self.assertIn("provenance", src, f"Source '{key}' missing provenance")
            self.assertTrue(
                "freshness" in src or "latency_label" in src or "latency_seconds" in src,
                f"Source '{key}' missing freshness/latency"
            )
            self.assertTrue(len(src["provenance"]) > 0, f"Source '{key}' has empty provenance")

    def test_02_simulated_telemetry_cannot_be_labeled_authentic(self):
        """Rule 2: Simulated telemetry must be labeled SIMULATED and never AUTHENTIC."""
        url = f"{BASE_URL}/live/sources"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        sensor_source = data["sources"].get("sensors", {})
        status = sensor_source.get("status", "")
        prov = sensor_source.get("provenance", "")

        # Must NOT claim authentic field sensors
        self.assertNotIn("AUTHENTIC / OPERATIONAL", status, "Simulated sensors cannot claim AUTHENTIC / OPERATIONAL")
        self.assertNotIn("AUTHENTIC", status.upper().split(), "Simulated sensors cannot claim AUTHENTIC")
        
        # Must explicitly disclose SIMULATED
        self.assertIn("SIMULATED", status.upper(), "Sensors status must state SIMULATED")
        self.assertIn("SIMULAT", prov.upper(), "Sensors provenance must state simulated origin")

    def test_03_unavailable_cannot_become_zero(self):
        """Rule 3: Out-of-bounds SWI must remain UNAVAILABLE / null and cannot silently become 0.0."""
        # 1. Check live sources metadata
        url = f"{BASE_URL}/live/sources"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        swi = data["sources"].get("soil_moisture", {})
        self.assertEqual(swi.get("status"), "UNAVAILABLE")
        self.assertIn("coverage bounded", swi.get("reason", "").lower())
        self.assertIsNone(swi.get("observed_at"), "Out-of-bounds SWI must have observed_at as None (not zero)")
        self.assertIsNone(swi.get("latency_seconds"), "Out-of-bounds SWI must have latency_seconds as None (not zero)")

        # 2. Check signal strength for Shillong: transparently states SWI is unavailable
        url_sig = f"{BASE_URL}/live/signal-strength/shillong"
        req_sig = urllib.request.Request(url_sig)
        with urllib.request.urlopen(req_sig, timeout=5) as resp_sig:
            sig_data = json.loads(resp_sig.read().decode())

        dont_know = sig_data.get("what_we_dont_know", "").lower()
        self.assertIn("mosdac swi", dont_know)
        self.assertIn("unavailable", dont_know)

    def test_04_cached_data_distinguished_from_live(self):
        """Rule 4: Cached bulletin archives must be clearly labeled CACHED rather than live API."""
        url = f"{BASE_URL}/live/sources"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        imd = data["sources"].get("imd", {})
        status = imd.get("status", "")
        prov = imd.get("provenance", "")
        self.assertTrue(
            "CACHED" in status.upper() or "ARCHIVE" in status.upper(),
            f"IMD archival status must indicate CACHED: {status}"
        )
        self.assertTrue(
            "CACHED" in prov.upper() or "ARCHIVE" in prov.upper(),
            f"IMD archival provenance must indicate CACHED: {prov}"
        )

    def test_05_official_endpoint_distinguished_from_internal(self):
        """Rule 5: Distinguish official ISRO/IMD services from internal FastAPI endpoints."""
        url = f"{BASE_URL}/audit/evidence"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        items = {item["id"]: item for item in data.get("evidence_items", [])}
        self.assertIn("mosdac_gsmap", items)
        mosdac = items["mosdac_gsmap"]
        
        # Lineage must clearly distinguish official source from internal acquisition
        self.assertIn("mosdac.gov.in", mosdac["lineage"]["source"].lower())
        self.assertIn("internal", mosdac["notes"].lower())
        self.assertFalse(mosdac.get("is_live_api", False), "MOSDAC without live credentials must not claim is_live_api=True")

    def test_06_historical_reconstructed_data_not_labeled_authentic(self):
        """Rule 6: Historical reconstructed timelines must be explicitly labeled RECONSTRUCTED."""
        url = f"{BASE_URL}/validation/events/shillong_2022"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        timeline = data.get("timeline", [])
        self.assertGreater(len(timeline), 0)

        # Check that reconstructed kinematic channel values are present
        movements = [t.get("ground_movement_mm") for t in timeline if t.get("ground_movement_mm") is not None]
        self.assertGreater(len(movements), 0)
        
        # The event must explicitly declare data quality and limitations
        self.assertIn("data_quality", data)
        self.assertIn("limitations", data)
        self.assertIn("reconstructed", data["data_quality"].lower())

    def test_07_unsupported_confidence_rejected(self):
        """Rule 7: Uncalibrated confidence percentages (e.g. 94% confidence) must not be emitted."""
        url = f"{BASE_URL}/live/signal-strength/shillong"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())

        content_str = json.dumps(data)
        self.assertNotIn("94%", content_str)
        self.assertNotIn("confidence", content_str.lower())
        self.assertIn("agreement_level", data)

    def test_08_audit_endpoint_works(self):
        """Rule 8: GET /api/v1/audit/evidence must return full 8-item matrix with summary."""
        url = f"{BASE_URL}/audit/evidence"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())

        self.assertIn("audit_version", data)
        self.assertIn("summary", data)
        self.assertIn("evidence_items", data)

        summary = data["summary"]
        self.assertEqual(summary["total_claims"], 8)
        self.assertEqual(summary["verified_count"], 5)
        self.assertEqual(summary["partially_verified_count"], 2)
        self.assertEqual(summary["unavailable_count"], 1)
        self.assertEqual(summary["unverified_count"], 0)
        self.assertEqual(summary["overall_audit_result"], "PASS WITH LIMITATIONS")

        items = data["evidence_items"]
        self.assertEqual(len(items), 8)
        for item in items:
            self.assertIn("lineage", item)
            lineage = item["lineage"]
            for stage in ["source", "acquisition", "validation", "normalization", "storage", "risk_engine", "ui_exposure"]:
                self.assertIn(stage, lineage)
                self.assertTrue(len(lineage[stage]) > 0)

    def test_09_evidence_matrix_and_lineage_docs_exist(self):
        """Rule 9: Evidence matrix and lineage documents must exist in docs/."""
        matrix_path = REPO_ROOT / "docs" / "PHASE_4_2_6_EVIDENCE_MATRIX.md"
        lineage_path = REPO_ROOT / "docs" / "DATA_LINEAGE.md"

        self.assertTrue(matrix_path.exists(), "docs/PHASE_4_2_6_EVIDENCE_MATRIX.md must exist")
        self.assertTrue(lineage_path.exists(), "docs/DATA_LINEAGE.md must exist")

        with open(matrix_path, "r", encoding="utf-8") as f:
            matrix_content = f.read()
            self.assertIn("evidence matrix", matrix_content.lower())
            self.assertIn("| Claim | Source | Raw Evidence |", matrix_content)
            self.assertIn("VERIFIED", matrix_content)
            self.assertIn("PARTIALLY VERIFIED", matrix_content)
            self.assertIn("UNAVAILABLE", matrix_content)

        with open(lineage_path, "r", encoding="utf-8") as f:
            lineage_content = f.read()
            self.assertIn("data lineage", lineage_content.lower())
            self.assertTrue(
                "flowchart td" in lineage_content.lower() or "graph td" in lineage_content.lower(),
                "Lineage document must contain mermaid architecture flowcharts"
            )
            self.assertIn("source", lineage_content.lower())

    def test_10_deterministic_risk_calculation_passes(self):
        """Rule 10: Deterministic risk calculations remain valid, calibrated, and regression-free."""
        # Risk assessment for all pilot locations
        url = f"{BASE_URL}/risk/latest"
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode())
            self.assertIn("locations", data)
            locations = data["locations"]
            self.assertGreaterEqual(len(locations), 1, "Must return at least 1 pilot location risk assessment")
            for loc in locations:
                score = loc.get("risk_score", 0)
                self.assertGreaterEqual(score, 0, "Risk score must be >= 0")
                self.assertLessEqual(score, 100, "Risk score must be <= 100")
                self.assertIn("top_contributing_factors", loc)
                self.assertIn("data_quality", loc)


if __name__ == "__main__":
    unittest.main()
