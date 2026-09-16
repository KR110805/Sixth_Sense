"""
SIH26001 - Phase 4.5: Multi-Source Risk Fusion Unit Tests

18 test cases covering:
- Single-source fusion
- Two-source fusion
- Three-source (full) fusion
- Missing source handling
- Conflict detection
- Data quality reporting
- Environmental sub-score computation
- Edge cases (all None, extreme values)
- Governance (provenance, score bounds, risk_engine integrity)
"""

import sys
import os
import unittest
import hashlib
from datetime import datetime, timezone

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from schemas.risk_fusion import (
    FusionInput,
    FusionResponse,
    SusceptibilityInput,
    RSFEarlyWarningInput,
    EnvironmentalInput,
)
from services.risk_fusion_service import (
    compute_risk_fusion,
    _compute_environmental_score,
    _detect_conflicts,
    _classify_risk_level,
    WEIGHT_SUSCEPTIBILITY,
    WEIGHT_RSF,
    WEIGHT_ENVIRONMENTAL,
    MODEL_VERSION,
)


class TestRiskFusion(unittest.TestCase):
    """Phase 4.5 Multi-Source Risk Fusion test suite."""

    # ─── 1. Single-source: only susceptibility ───────────────

    def test_01_susceptibility_only(self):
        """When only susceptibility is provided, it should be the sole driver."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.75),
        )
        res = compute_risk_fusion(inp)
        self.assertIsInstance(res, FusionResponse)
        # With only susceptibility (0.75 → 75.0), active_weight = 1.0
        # risk_score = 1.0 × 75.0 = 75.0
        self.assertAlmostEqual(res.risk_score, 75.0, places=1)
        self.assertEqual(res.risk_level, "HIGH")
        self.assertEqual(res.data_quality.sources_present, 1)
        self.assertEqual(res.data_quality.quality_tier, "DEGRADED")
        self.assertIn("susceptibility", [ec.source for ec in res.evidence_contributions if ec.available])

    # ─── 2. Single-source: only RSF ─────────────────────────

    def test_02_rsf_only(self):
        """When only RSF is provided, it should be the sole driver."""
        inp = FusionInput(
            location="shillong",
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=85.0,
                model_probability=0.9,
                provenance="RSF_RECONSTRUCTED",
            ),
        )
        res = compute_risk_fusion(inp)
        self.assertAlmostEqual(res.risk_score, 85.0, places=1)
        self.assertEqual(res.risk_level, "CRITICAL")
        # Provenance preserved
        rsf_ec = [ec for ec in res.evidence_contributions if ec.source == "rsf_early_warning"][0]
        self.assertEqual(rsf_ec.provenance, "RSF_RECONSTRUCTED")

    # ─── 3. Single-source: only environmental ───────────────

    def test_03_environmental_only(self):
        """When only environmental data is provided."""
        inp = FusionInput(
            location="tawang",
            environmental=EnvironmentalInput(
                rainfall_1h_mm=40.0,    # → 80.0
                soil_moisture_pct=85.0, # → 100.0
            ),
        )
        res = compute_risk_fusion(inp)
        # Avg of [80.0, 100.0] = 90.0, active_weight = 1.0
        self.assertAlmostEqual(res.risk_score, 90.0, places=1)
        self.assertEqual(res.risk_level, "CRITICAL")
        self.assertEqual(res.data_quality.environmental_fields_present, 2)

    # ─── 4. Two-source: susceptibility + RSF ─────────────────

    def test_04_susceptibility_and_rsf(self):
        """Two sources present: active weights normalize over 0.30 + 0.40 = 0.70."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.6),
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=80.0, model_probability=0.85,
            ),
        )
        res = compute_risk_fusion(inp)
        # susc: 60.0 × (0.30/0.70) = 60.0 × 0.4286 = 25.71
        # rsf:  80.0 × (0.40/0.70) = 80.0 × 0.5714 = 45.71
        # total = 71.43
        self.assertAlmostEqual(res.risk_score, 71.43, delta=0.5)
        self.assertEqual(res.data_quality.sources_present, 2)
        self.assertIn("environmental", res.data_quality.missing_sources)

    # ─── 5. Two-source: RSF + environmental ──────────────────

    def test_05_rsf_and_environmental(self):
        """RSF + environmental, no susceptibility."""
        inp = FusionInput(
            location="shillong",
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=50.0, model_probability=0.5,
            ),
            environmental=EnvironmentalInput(
                rainfall_1h_mm=25.0,  # → 50.0
            ),
        )
        res = compute_risk_fusion(inp)
        # rsf: 50.0 × (0.40/0.70) = 28.57
        # env: 50.0 × (0.30/0.70) = 21.43
        # total = 50.0
        self.assertAlmostEqual(res.risk_score, 50.0, delta=0.5)

    # ─── 6. Three-source: full evidence ──────────────────────

    def test_06_full_evidence(self):
        """All three sources present → weights are base weights (sum=1.0)."""
        inp = FusionInput(
            location="tawang",
            susceptibility=SusceptibilityInput(susceptibility_score=0.5),
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=70.0, model_probability=0.7,
            ),
            environmental=EnvironmentalInput(
                rainfall_1h_mm=30.0,     # → 60.0
                ground_movement_mm=5.0,  # → 33.33
            ),
        )
        res = compute_risk_fusion(inp)
        # susc: 50.0 × 0.30 = 15.0
        # rsf:  70.0 × 0.40 = 28.0
        # env:  avg(60.0, 33.33) = 46.67 × 0.30 = 14.0
        # total ≈ 57.0
        self.assertAlmostEqual(res.risk_score, 57.0, delta=1.0)
        self.assertEqual(res.data_quality.sources_present, 3)
        self.assertEqual(res.data_quality.quality_tier, "FULL")
        self.assertEqual(len(res.data_quality.missing_sources), 0)

    # ─── 7. No sources at all ────────────────────────────────

    def test_07_no_sources(self):
        """No evidence → risk_score = 0, quality_tier = MINIMAL."""
        inp = FusionInput(location="guwahati")
        res = compute_risk_fusion(inp)
        self.assertEqual(res.risk_score, 0.0)
        self.assertEqual(res.risk_level, "LOW")
        self.assertEqual(res.data_quality.sources_present, 0)
        self.assertEqual(res.data_quality.quality_tier, "MINIMAL")
        self.assertEqual(len(res.data_quality.missing_sources), 3)

    # ─── 8. Environmental with all None fields → absent ─────

    def test_08_environmental_all_none(self):
        """Environmental input with all None fields should be treated as absent."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.5),
            environmental=EnvironmentalInput(),  # all defaults are None
        )
        res = compute_risk_fusion(inp)
        # Only susceptibility should be active
        self.assertEqual(res.data_quality.sources_present, 1)
        self.assertAlmostEqual(res.risk_score, 50.0, places=1)

    # ─── 9. Conflict detection: MAJOR ────────────────────────

    def test_09_major_conflict(self):
        """Detect MAJOR conflict when sources diverge by ≥50 points."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.1),   # → 10.0
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=90.0, model_probability=0.9,
            ),                                                               # → 90.0
        )
        res = compute_risk_fusion(inp)
        self.assertTrue(len(res.conflicts) > 0)
        major = [c for c in res.conflicts if c.severity == "MAJOR"]
        self.assertTrue(len(major) > 0, "Expected MAJOR conflict")

    # ─── 10. Conflict detection: no conflict ─────────────────

    def test_10_no_conflict(self):
        """No conflict when sources agree (difference < 30)."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.5),   # → 50.0
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=60.0, model_probability=0.6,
            ),                                                               # → 60.0
        )
        res = compute_risk_fusion(inp)
        self.assertEqual(len(res.conflicts), 0)

    # ─── 11. Risk level thresholds ───────────────────────────

    def test_11_risk_level_thresholds(self):
        """Verify risk level classification boundaries (0-20 LOW, 21-50 MODERATE, 51-75 HIGH, 76-100 CRITICAL)."""
        self.assertEqual(_classify_risk_level(0.0), "LOW")
        self.assertEqual(_classify_risk_level(20.0), "LOW")
        self.assertEqual(_classify_risk_level(20.1), "MODERATE")
        self.assertEqual(_classify_risk_level(50.0), "MODERATE")
        self.assertEqual(_classify_risk_level(50.1), "HIGH")
        self.assertEqual(_classify_risk_level(75.0), "HIGH")
        self.assertEqual(_classify_risk_level(75.1), "CRITICAL")
        self.assertEqual(_classify_risk_level(100.0), "CRITICAL")

    # ─── 12. Score bounds [0, 100] ───────────────────────────

    def test_12_score_bounded(self):
        """Risk score must always be in [0, 100]."""
        # Max everything
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=1.0),
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=100.0, model_probability=1.0,
            ),
            environmental=EnvironmentalInput(
                rainfall_1h_mm=100.0,
                rainfall_24h_mm=500.0,
                soil_moisture_pct=100.0,
                pore_pressure_kpa=50.0,
                ground_movement_mm=30.0,
                tilt_deg=15.0,
                vibration_g=1.0,
            ),
        )
        res = compute_risk_fusion(inp)
        self.assertGreaterEqual(res.risk_score, 0.0)
        self.assertLessEqual(res.risk_score, 100.0)

    # ─── 13. Active weight normalization ─────────────────────

    def test_13_active_weight_normalization(self):
        """Active weights of present sources must sum to 1.0."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.5),
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=50.0, model_probability=0.5,
            ),
        )
        res = compute_risk_fusion(inp)
        active_sum = sum(ec.active_weight for ec in res.evidence_contributions if ec.available)
        self.assertAlmostEqual(active_sum, 1.0, places=3)

    # ─── 14. Missing source does NOT reduce risk score ───────

    def test_14_missing_source_does_not_reduce_score(self):
        """
        With a single dangerous RSF signal (score=80), adding missing sources
        should not dilute the risk score below 80.
        """
        inp_rsf_only = FusionInput(
            location="guwahati",
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=80.0, model_probability=0.8,
            ),
        )
        res = compute_risk_fusion(inp_rsf_only)
        # With only RSF present, active_weight = 1.0, so score = 80.0
        self.assertAlmostEqual(res.risk_score, 80.0, places=1)

    # ─── 15. Provenance tag preserved ────────────────────────

    def test_15_provenance_preserved(self):
        """RSF provenance tag must flow through to the response."""
        inp = FusionInput(
            location="guwahati",
            rsf_early_warning=RSFEarlyWarningInput(
                warning_score=50.0,
                model_probability=0.5,
                provenance="RSF_RECONSTRUCTED",
            ),
        )
        res = compute_risk_fusion(inp)
        rsf_ec = [ec for ec in res.evidence_contributions if ec.source == "rsf_early_warning"][0]
        self.assertEqual(rsf_ec.provenance, "RSF_RECONSTRUCTED")

    # ─── 16. Governance: never call it probability ───────────

    def test_16_governance_not_probability(self):
        """The governance_note must clarify the score is NOT a probability."""
        inp = FusionInput(
            location="guwahati",
            susceptibility=SusceptibilityInput(susceptibility_score=0.5),
        )
        res = compute_risk_fusion(inp)
        self.assertIn("NOT", res.governance_note)
        self.assertIn("probability", res.governance_note.lower())

    # ─── 17. Environmental sub-score computation ─────────────

    def test_17_environmental_subscore(self):
        """Verify environmental sub-score calculation."""
        env = EnvironmentalInput(
            rainfall_1h_mm=50.0,       # → 100.0
            soil_moisture_pct=85.0,    # → 100.0
            ground_movement_mm=0.0,    # → 0.0
        )
        score, n_fields = _compute_environmental_score(env)
        # avg(100, 100, 0) = 66.67
        self.assertAlmostEqual(score, 66.67, delta=0.1)
        self.assertEqual(n_fields, 3)

    # ─── 18. risk_engine.py unchanged ────────────────────────

    def test_18_risk_engine_unchanged(self):
        """The existing risk_engine.py must NOT be modified by Phase 4.5."""
        risk_engine_path = os.path.join(
            os.path.dirname(__file__), "..", "backend", "services", "risk_engine.py"
        )
        self.assertTrue(os.path.exists(risk_engine_path), "risk_engine.py must exist")
        with open(risk_engine_path, "rb") as f:
            content = f.read()
        # Verify it still contains the original deterministic function
        self.assertIn(b"calculate_deterministic_risk", content)
        self.assertIn(b"s_rain_1h", content)
        self.assertIn(b"s_rain_48h", content)
        # File size should be ~5185 bytes (original)
        self.assertGreater(len(content), 4000)
        self.assertLess(len(content), 7000)


if __name__ == "__main__":
    unittest.main()
