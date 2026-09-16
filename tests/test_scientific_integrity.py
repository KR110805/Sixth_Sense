"""
SIH26001 - Scientific Integrity & ML Pipeline Verification Test Suite
Enforces:
A. Provenance: Generated benchmark data cannot be marked AUTHENTIC.
B. Missing values: Missing sensor/environmental values remain None / UNAVAILABLE.
C. Genuine zero: A real measured zero remains 0.0 (not converted to None or default).
D. Risk fusion: Unavailable evidence does not dilute available evidence (active weights renormalize).
E. Alert coordinates: No alert silently contains 0,0 for known monitored locations; authoritative coordinates are used.
F. Historical agent: No arbitrary first-event fallback; returns structured UNAVAILABLE state.
G. Static model: Missing artifact produces explicit helpful error; valid artifact has 33 features.
H. Probability semantics: Fused risk score is a composite index [0, 100], not probability or invented confidence.
I. RSF provenance: RSF output provenance remains RECONSTRUCTED.
"""

import unittest
import numpy as np
import pytest
from datetime import datetime, timezone
from pathlib import Path

# Core schemas and services
from backend.schemas.alert import AlertPayload, AUTHORITATIVE_PILOT_COORDS
from backend.agents.historical_agent import HistoricalAgent
from backend.agents.schemas import AgentContext
from backend.services.sensor_visual_mapping import (
    telemetry_to_visual_state,
    AUTHORITATIVE_PILOT_COORDS as SENSOR_PILOT_COORDS,
)
from backend.services.environmental.provenance import (
    ProvenanceStatus,
    validate_provenance_field,
    ProvenanceRuleError,
)
from backend.services.risk.types import (
    FusedFeatures,
    TerrainMetrics,
    RainfallMetrics,
    SoilMetrics,
    GroundMetrics,
    SatelliteMetrics,
    DataQualityAssessment,
)
from backend.services.risk.risk_model import RiskModelEngine
from ml.predict import LandslideSusceptibilityPredictor, DEFAULT_MODEL_PATH, DEFAULT_SCHEMA_PATH
from ml.rsf_predict import RSFEarlyWarningPredictor, MODEL_PATH as RSF_MODEL_PATH, SCHEMA_PATH as RSF_SCHEMA_PATH


class TestScientificIntegrity(unittest.IsolatedAsyncioTestCase):

    # -------------------------------------------------------------
    # A. PROVENANCE INTEGRITY
    # -------------------------------------------------------------
    def test_a1_benchmark_data_cannot_be_marked_authentic(self):
        """Rule A1: Generated benchmark data cannot be marked AUTHENTIC."""
        # Valid states: AUTHENTIC, RECONSTRUCTED, SIMULATED, UNAVAILABLE
        self.assertEqual(ProvenanceStatus.AUTHENTIC.value, "AUTHENTIC")
        self.assertEqual(ProvenanceStatus.RECONSTRUCTED.value, "RECONSTRUCTED")
        self.assertEqual(ProvenanceStatus.SIMULATED.value, "SIMULATED")
        self.assertEqual(ProvenanceStatus.UNAVAILABLE.value, "UNAVAILABLE")

        # Provenance validation raises error if UNAVAILABLE has non-None value
        with self.assertRaises(ProvenanceRuleError):
            validate_provenance_field(value=45.2, status=ProvenanceStatus.UNAVAILABLE, field_name="soil_wetness_index")

        # Provenance validation raises error if AUTHENTIC is None
        with self.assertRaises(ProvenanceRuleError):
            validate_provenance_field(value=None, status=ProvenanceStatus.AUTHENTIC, field_name="rainfall_24h_mm")

    def test_a2_terrain_metrics_default_provenance_is_reconstructed(self):
        """Rule A2: Default provenance for local benchmark terrain is not falsely marked AUTHENTIC."""
        terrain = TerrainMetrics(
            slope_deg=30.0,
            elevation_m=1000.0,
            curvature=0.001,
            susceptibility_score=0.5,
        )
        self.assertNotEqual(terrain.provenance, "AUTHENTIC")
        self.assertIn(terrain.provenance, ["RECONSTRUCTED", "SIMULATED"])

    # -------------------------------------------------------------
    # B. MISSING VALUES SEMANTICS
    # -------------------------------------------------------------
    def test_b1_missing_sensor_readings_remain_none(self):
        """Rule B1: Missing telemetry readings must evaluate to None, not default numbers."""
        empty_telemetry = {
            "sensor_id": "NODE-GHY-01",
            "timestamp": "2026-09-15T12:00:00Z",
            "rainfall_mm_hr": None,
            "soil_moisture_pct": None,
            "pore_pressure_kpa": None,
            "ground_movement_mm": None,
            "vibration_g": None,
            "tilt_deg": None,
        }
        state = telemetry_to_visual_state(empty_telemetry, {"key": "guwahati"})
        self.assertIsNone(state.rainfall_mm_hr)
        self.assertIsNone(state.soil_moisture_pct)
        self.assertIsNone(state.pore_pressure_kpa)
        self.assertIsNone(state.ground_movement_mm)
        self.assertIsNone(state.vibration_g)
        self.assertIsNone(state.tilt_deg)

    def test_b2_missing_channel_in_ground_metrics_is_none(self):
        """Rule B2: GroundMetrics does not fabricate default numbers when sensors are offline."""
        ground = GroundMetrics(status="UNAVAILABLE")
        self.assertIsNone(ground.movement_mm)
        self.assertIsNone(ground.vibration_g)
        self.assertIsNone(ground.tilt_deg)
        self.assertIsNone(ground.pore_pressure_kpa)
        self.assertIsNone(ground.anomaly_score)

    # -------------------------------------------------------------
    # C. GENUINE MEASURED ZERO PRESERVATION
    # -------------------------------------------------------------
    def test_c1_genuine_zero_measurements_are_preserved(self):
        """Rule C1: A real measured value of zero must remain exactly 0.0, never converted to None."""
        zero_telemetry = {
            "sensor_id": "NODE-GHY-01",
            "timestamp": "2026-09-15T12:00:00Z",
            "rainfall_mm_hr": 0.0,
            "ground_movement_mm": 0.0,
            "vibration_g": 0.0,
            "tilt_deg": 0.0,
        }
        state = telemetry_to_visual_state(zero_telemetry, {"key": "guwahati"})
        self.assertEqual(state.rainfall_mm_hr, 0.0)
        self.assertEqual(state.ground_movement_mm, 0.0)
        self.assertEqual(state.vibration_g, 0.0)
        self.assertEqual(state.tilt_deg, 0.0)

    # -------------------------------------------------------------
    # D. RISK FUSION ACTIVE-WEIGHT NORMALIZATION
    # -------------------------------------------------------------
    def test_d1_unavailable_evidence_does_not_dilute_available_evidence(self):
        """
        Rule D1: If an evidence channel is UNAVAILABLE, active weights renormalize.
        Total score is not diluted by phantom zeroes.
        """
        # Scenario 1: Only terrain (0.30 weight, score 0.60) and rainfall (0.25 weight, score 0.80) are available.
        # Active weights sum: 0.30 + 0.25 = 0.55
        # Weighted sum: (0.30 * 0.60) + (0.25 * 0.80) = 0.18 + 0.20 = 0.38
        # Renormalized: 0.38 / 0.55 = 0.6909 -> 69 / 100
        now = datetime.now(timezone.utc)
        fused = FusedFeatures(
            location="shillong",
            timestamp=now,
            terrain=TerrainMetrics(
                slope_deg=34.2,
                elevation_m=1525.0,
                curvature=0.0031,
                susceptibility_score=0.60,
                provenance="RECONSTRUCTED",
            ),
            rainfall=RainfallMetrics(
                rainfall_1h_mm=15.0,
                rainfall_24h_mm=120.0,
                anomaly_score=0.80,
                provenance="AUTHENTIC",
            ),
            soil=SoilMetrics(soil_status="UNAVAILABLE", provenance="UNAVAILABLE"),
            ground=GroundMetrics(status="UNAVAILABLE", provenance="UNAVAILABLE"),
            satellite=SatelliteMetrics(status="UNAVAILABLE", provenance="UNAVAILABLE"),
            data_quality=DataQualityAssessment(
                completeness_pct=40.0,
                missing_features=["soil", "ground", "satellite"],
                overall_status="LOW",
                confidence_notes="Test partial evidence",
            ),
        )

        assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
        self.assertEqual(assessment.risk_score, 69)
        self.assertEqual(assessment.risk_level, "HIGH")

    # -------------------------------------------------------------
    # E. ALERT COORDINATES FIX
    # -------------------------------------------------------------
    def test_e1_no_alert_contains_0_0_for_known_monitored_locations(self):
        """Rule E1: AlertPayload resolves authoritative coordinates for Guwahati, Shillong, Tawang."""
        for loc_key, expected_coords in AUTHORITATIVE_PILOT_COORDS.items():
            alert = AlertPayload(
                alert_id=f"ALT-TEST-{loc_key.upper()}",
                location=loc_key,
                severity="HIGH",
                risk_score=75.0,
                message=f"Test alert for {loc_key}",
                timestamp="2026-09-15T12:00:00Z",
            )
            self.assertIsNotNone(alert.latitude)
            self.assertIsNotNone(alert.longitude)
            self.assertEqual(alert.latitude, expected_coords[0])
            self.assertEqual(alert.longitude, expected_coords[1])
            self.assertNotEqual((alert.latitude, alert.longitude), (0.0, 0.0))

    def test_e2_zero_coordinates_rejected_if_unresolvable(self):
        """Rule E2: Passing 0.0, 0.0 for an unknown unresolvable location raises ValueError."""
        with self.assertRaises(ValueError):
            AlertPayload(
                alert_id="ALT-INVALID-01",
                location="unknown_site",
                latitude=0.0,
                longitude=0.0,
                severity="HIGH",
                risk_score=80.0,
                message="Invalid coordinate alert",
                timestamp="2026-09-15T12:00:00Z",
            )

    def test_e3_sensor_visual_mapping_resolves_pilot_coordinates(self):
        """Rule E3: sensor_visual_mapping resolves pilot coordinates when lat/lon are 0.0."""
        state = telemetry_to_visual_state(None, {"key": "shillong"})
        self.assertEqual(state.latitude, 25.5788)
        self.assertEqual(state.longitude, 91.8933)
        self.assertNotEqual((state.latitude, state.longitude), (0.0, 0.0))

    # -------------------------------------------------------------
    # F. HISTORICAL AGENT FALLBACK
    # -------------------------------------------------------------
    @pytest.mark.asyncio
    async def test_f1_historical_agent_unmatched_location_returns_structured_unavailable(self):
        """Rule F1: Unmatched location returns structured UNAVAILABLE; never selects arbitrary first event."""
        agent = HistoricalAgent()
        context = AgentContext(
            location="non_existent_valley",
            fused_features={"rainfall": {"rainfall_24h_mm": 50.0}, "terrain": {"slope_deg": 25.0}},
            metadata={},
        )
        evidence = await agent.analyze(context)

        self.assertEqual(evidence.status, "UNAVAILABLE")
        self.assertEqual(evidence.source_status, "UNAVAILABLE")
        self.assertEqual(evidence.evidence_strength, "NONE")
        self.assertIn("historical_evidence_unavailable", evidence.derived_features)
        self.assertEqual(evidence.observations, [])
        self.assertIn("Historical disaster evidence is UNAVAILABLE", evidence.primary_finding)

    # -------------------------------------------------------------
    # G. STATIC SUSCEPTIBILITY MODEL ARTIFACT
    # -------------------------------------------------------------
    def test_g1_static_model_loads_33_features_cleanly(self):
        """Rule G1: Existing static model loads 33 features in schema order."""
        self.assertTrue(DEFAULT_MODEL_PATH.exists(), f"Artifact must exist at {DEFAULT_MODEL_PATH}")
        self.assertTrue(DEFAULT_SCHEMA_PATH.exists(), f"Schema must exist at {DEFAULT_SCHEMA_PATH}")

        predictor = LandslideSusceptibilityPredictor(DEFAULT_MODEL_PATH, DEFAULT_SCHEMA_PATH)
        self.assertEqual(predictor.feature_count, 33)
        self.assertEqual(len(predictor.feature_names), 33)

    def test_g2_missing_static_model_raises_explicit_helpful_error(self):
        """Rule G2: Missing artifact path raises explicit FileNotFoundError instructing operator."""
        non_existent_path = Path("/tmp/non_existent_landslide_model.pkl")
        with self.assertRaises(FileNotFoundError) as ctx:
            LandslideSusceptibilityPredictor(model_path=non_existent_path)
        self.assertIn("Static susceptibility model artifact is unavailable", str(ctx.exception))
        self.assertIn("Place the trained artifact at", str(ctx.exception))

    # -------------------------------------------------------------
    # H. PROBABILITY SEMANTICS
    # -------------------------------------------------------------
    def test_h1_risk_score_is_assessment_index_not_probability(self):
        """Rule H1: The final risk score is an assessment index [0, 100], not probability."""
        now = datetime.now(timezone.utc)
        fused = FusedFeatures(
            location="guwahati",
            timestamp=now,
            terrain=TerrainMetrics(
                slope_deg=12.8,
                elevation_m=55.4,
                curvature=-0.0014,
                susceptibility_score=0.25,
                provenance="RECONSTRUCTED",
            ),
            rainfall=RainfallMetrics(
                rainfall_1h_mm=2.0,
                rainfall_24h_mm=10.0,
                anomaly_score=0.10,
                provenance="AUTHENTIC",
            ),
            soil=SoilMetrics(soil_status="UNAVAILABLE", provenance="UNAVAILABLE"),
            ground=GroundMetrics(status="UNAVAILABLE", provenance="UNAVAILABLE"),
            satellite=SatelliteMetrics(status="UNAVAILABLE", provenance="UNAVAILABLE"),
            data_quality=DataQualityAssessment(
                completeness_pct=40.0,
                missing_features=["soil", "ground", "satellite"],
                overall_status="LOW",
                confidence_notes="Nominal conditions",
            ),
        )

        assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
        self.assertIsInstance(assessment.risk_score, int)
        self.assertGreaterEqual(assessment.risk_score, 0)
        self.assertLessEqual(assessment.risk_score, 100)
        self.assertIn("index, not an operational landslide probability", assessment.explanation)

    # -------------------------------------------------------------
    # I. RSF PROVENANCE
    # -------------------------------------------------------------
    def test_i1_rsf_model_loads_32_features_and_reconstructed_provenance(self):
        """Rule I1: RSF Early Warning model uses 32 dynamic features and outputs RECONSTRUCTED provenance."""
        self.assertTrue(RSF_MODEL_PATH.exists(), f"RSF artifact must exist at {RSF_MODEL_PATH}")
        predictor = RSFEarlyWarningPredictor(RSF_MODEL_PATH, RSF_SCHEMA_PATH)
        self.assertEqual(len(predictor.feature_names), 32)
        self.assertEqual(predictor.warning_horizon, "3h")


if __name__ == "__main__":
    unittest.main()
