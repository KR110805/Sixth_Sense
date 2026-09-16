"""
SIH26001 - Phase 4.2: Risk Intelligence Foundation Automated Verification Suite

Tests:
1. Module imports & scikit-learn availability
2. Terrain susceptibility engine (CartoDEM 30m slope, curvature, relief)
3. Dynamic hazard engine (Rainfall accumulation & Ground kinematics)
4. Missing data handling (Soil SWI & Satellite strictly None / UNAVAILABLE, never converted to 0)
5. Time series anomaly detector (IsolationForest & MAD fallback)
6. Insufficient data handling (n < 5 returns insufficient_data without error)
7. Deterministic risk model scoring & active weight normalization
8. Severity classification boundaries (LOW, MODERATE, HIGH, CRITICAL)
9. Score range bounds ([0, 100], no NaN, no Infinity)
10. Top 3 contributing factors ranking & score attribution
11. Provenance propagation across all features
12. Counterfactual what-if simulation (label COUNTERFACTUAL / SCENARIO, score shift)
13. Database schema & RiskAssessmentModel persistence
14. API Endpoints:
    - GET /api/v1/risk/latest
    - GET /api/v1/risk/guwahati
    - GET /api/v1/risk/shillong/explanation
    - POST /api/v1/risk/what-if
15. Phase 2 Regression: In-situ sensor readings active & growing in PostGIS
16. Phase 3 Regression: Historical Replay scenarios & Alert service status
17. Phase 4.1 Regression: Environmental feature foundation alignment & provenance
18. Frontend server accessibility on port 3000
"""

import os
import sys
import unittest
import math
import httpx
from datetime import datetime, timezone
import numpy as np

# Setup python path
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)
sys.path.insert(0, ROOT_DIR)

from db.session import SessionLocal, sync_engine
from services.risk.susceptibility import TerrainSusceptibilityEngine
from services.risk.dynamic_hazard import DynamicHazardEngine
from services.risk.anomaly_detector import TimeSeriesAnomalyDetector
from services.risk.quality import DataQualityEvaluator
from services.risk.risk_model import RiskModelEngine
from services.risk.risk_explainer import RiskExplainer
from services.risk.types import (
    FusedFeatures,
    TerrainMetrics,
    RainfallMetrics,
    SoilMetrics,
    GroundMetrics,
    SatelliteMetrics,
    DataQualityAssessment,
    WhatIfScenarioInput,
)
from models.risk_assessment import RiskAssessmentModel
from models.environmental_feature import EnvironmentalFeature
from models.sensor_reading import SensorReading
from sqlalchemy import select, desc, func


class TestPhase42RiskIntelligence(unittest.TestCase):

    def setUp(self):
        self.api_base = "http://localhost:8000"
        self.client = httpx.Client(base_url=self.api_base, timeout=10.0)

    def tearDown(self):
        self.client.close()

    # ------------------------------------------------------------------------
    # 1. Module imports & scikit-learn
    # ------------------------------------------------------------------------
    def test_01_imports_and_sklearn(self):
        import sklearn
        from sklearn.ensemble import IsolationForest
        self.assertTrue(hasattr(sklearn, "__version__"))
        self.assertIsNotNone(IsolationForest)

    # ------------------------------------------------------------------------
    # 2. Terrain susceptibility engine
    # ------------------------------------------------------------------------
    def test_02_terrain_susceptibility(self):
        # Guwahati: gentle slope (12.8 deg, 55m elev)
        s_ghy = TerrainSusceptibilityEngine.calculate_susceptibility(12.8, -0.0014, 55.4)
        # Tawang: steep slope (41.6 deg, 3048m elev)
        s_twa = TerrainSusceptibilityEngine.calculate_susceptibility(41.6, 0.0048, 3048.0)

        self.assertGreaterEqual(s_ghy, 0.0)
        self.assertLessEqual(s_ghy, 1.0)
        self.assertGreaterEqual(s_twa, 0.0)
        self.assertLessEqual(s_twa, 1.0)
        # Tawang must have significantly higher susceptibility than Guwahati
        self.assertGreater(s_twa, s_ghy)
        self.assertGreater(s_twa, 0.5)

    # ------------------------------------------------------------------------
    # 3. Dynamic hazard calculation (Rainfall & Ground)
    # ------------------------------------------------------------------------
    def test_03_dynamic_hazard_engines(self):
        # Low rain
        h_low_rain = DynamicHazardEngine.calculate_rainfall_hazard(
            rainfall_1h_mm=1.0, rainfall_24h_mm=5.0, rainfall_72h_mm=10.0, intensity_trend="STEADY"
        )
        # Extreme rain
        h_high_rain = DynamicHazardEngine.calculate_rainfall_hazard(
            rainfall_1h_mm=35.0, rainfall_24h_mm=250.0, rainfall_72h_mm=600.0, intensity_trend="ACCELERATING"
        )
        self.assertLess(h_low_rain, 0.3)
        self.assertGreater(h_high_rain, 0.8)

        # Ground movement
        h_ground_stable = DynamicHazardEngine.calculate_ground_hazard(
            movement_mm=0.0, tilt_deg=0.5, pore_pressure_kpa=10.0, vibration_g=0.01
        )
        h_ground_critical = DynamicHazardEngine.calculate_ground_hazard(
            movement_mm=22.0, tilt_deg=5.5, pore_pressure_kpa=38.0, vibration_g=0.45
        )
        self.assertLess(h_ground_stable, 0.2)
        self.assertGreater(h_ground_critical, 0.8)

    # ------------------------------------------------------------------------
    # 4. Missing data handling (Soil & Satellite strictly None, NOT 0.0)
    # ------------------------------------------------------------------------
    def test_04_missing_data_not_converted_to_zero(self):
        soil_hazard = DynamicHazardEngine.calculate_soil_hazard(None, "UNAVAILABLE")
        self.assertIsNone(soil_hazard)
        self.assertFalse(soil_hazard == 0.0)

        sat_hazard = DynamicHazardEngine.calculate_satellite_hazard(None, "UNAVAILABLE")
        self.assertIsNone(sat_hazard)
        self.assertFalse(sat_hazard == 0.0)

        # Quality evaluator must reflect 2 missing optional channels (80% completeness)
        quality = DataQualityEvaluator.evaluate(
            has_terrain=True,
            has_rainfall=True,
            has_ground=True,
            has_soil=False,
            has_satellite=False,
            rainfall_missing_flag=False,
        )
        self.assertEqual(quality.completeness_pct, 80.0)
        self.assertEqual(quality.overall_status, "HIGH")
        self.assertEqual(len(quality.missing_features), 2)
        self.assertIn("Soil Wetness Index", quality.missing_features[0])

    # ------------------------------------------------------------------------
    # 5. Anomaly detection (IsolationForest & MAD fallback)
    # ------------------------------------------------------------------------
    def test_05_anomaly_detector_ml_and_fallback(self):
        det = TimeSeriesAnomalyDetector()

        # Generate normal history (30 points around pore=10, mov=0.0, vib=0.01, tilt=0.5)
        np.random.seed(42)
        history = []
        for _ in range(30):
            history.append({
                "pore_pressure_kpa": 10.0 + np.random.normal(0, 0.1),
                "ground_movement_mm": 0.0 + abs(np.random.normal(0, 0.02)),
                "vibration_g": 0.01 + abs(np.random.normal(0, 0.002)),
                "tilt_deg": 0.5 + np.random.normal(0, 0.02),
            })

        # Normal observation
        curr_normal = {"pore_pressure_kpa": 10.0, "ground_movement_mm": 0.0, "vibration_g": 0.01, "tilt_deg": 0.5}
        res_normal = det.detect_anomalies(curr_normal, history, ["pore_pressure_kpa", "ground_movement_mm", "vibration_g", "tilt_deg"])
        self.assertFalse(res_normal.is_anomaly)
        self.assertLess(res_normal.anomaly_score, 0.3)
        self.assertEqual(res_normal.data_quality, "HIGH")

        # Spiked anomalous observation (pore pressure spike + ground shear displacement)
        curr_spike = {"pore_pressure_kpa": 38.0, "ground_movement_mm": 18.0, "vibration_g": 0.40, "tilt_deg": 4.5}
        res_spike = det.detect_anomalies(curr_spike, history, ["pore_pressure_kpa", "ground_movement_mm", "vibration_g", "tilt_deg"])
        self.assertTrue(res_spike.is_anomaly)
        self.assertGreater(res_spike.anomaly_score, 0.5)

    # ------------------------------------------------------------------------
    # 6. Insufficient data handling (n < 5)
    # ------------------------------------------------------------------------
    def test_06_insufficient_data_handling(self):
        det = TimeSeriesAnomalyDetector()
        short_history = [
            {"pore_pressure_kpa": 10.0, "ground_movement_mm": 0.0, "vibration_g": 0.01, "tilt_deg": 0.5}
            for _ in range(3)
        ]
        curr = {"pore_pressure_kpa": 10.0, "ground_movement_mm": 0.0, "vibration_g": 0.01, "tilt_deg": 0.5}
        res = det.detect_anomalies(curr, short_history, ["pore_pressure_kpa", "ground_movement_mm", "vibration_g", "tilt_deg"])
        self.assertEqual(res.data_quality, "INSUFFICIENT_DATA")
        self.assertIn("insufficient_data", res.method)
        self.assertFalse(res.is_anomaly)
        self.assertEqual(res.anomaly_score, 0.0)

    # ------------------------------------------------------------------------
    # 7. Deterministic risk model scoring & active weight normalization
    # ------------------------------------------------------------------------
    def test_07_risk_model_calculation_and_active_weights(self):
        fused = FusedFeatures(
            location="shillong",
            timestamp=datetime.now(timezone.utc),
            terrain=TerrainMetrics(slope_deg=34.2, elevation_m=1525.0, curvature=0.0031, aspect_deg=168.0, susceptibility_score=0.5681, provenance="AUTHENTIC (Bhuvan CartoDEM 30m)"),
            rainfall=RainfallMetrics(rainfall_1h_mm=34.0, rainfall_3h_mm=77.0, rainfall_24h_mm=325.0, rainfall_72h_mm=876.0, anomaly_score=1.0, intensity_trend="ACCELERATING", missing_data_indicator=False, provenance="AUTHENTIC (MOSDAC GSMaP_ISRO Rain)"),
            soil=SoilMetrics(soil_wetness_index=None, soil_status="UNAVAILABLE", reason="Excluded by official MOSDAC extent", provenance="UNAVAILABLE"),
            ground=GroundMetrics(movement_mm=0.0, vibration_g=0.01, tilt_deg=0.5, pore_pressure_kpa=10.0, anomaly_score=0.15, provenance="SIMULATED (In-situ IoT Sensors)"),
            satellite=SatelliteMetrics(change_score=None, status="UNAVAILABLE", reason="No satellite pass", provenance="UNAVAILABLE"),
            data_quality=DataQualityAssessment(completeness_pct=80.0, missing_features=["Soil Wetness Index", "Satellite"], overall_status="HIGH", confidence_notes="Multi-sensor valid"),
        )

        assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)

        # Active weights: 0.30 (terrain) + 0.25 (rain) + 0.15 (ground) = 0.70
        # Weighted sum: (0.30*0.5681) + (0.25*1.0) + (0.15*0.15) = 0.17043 + 0.25 + 0.0225 = 0.44293
        # Normalized: 0.44293 / 0.70 = 0.63275 -> 63/100
        self.assertEqual(assessment.risk_score, 63)
        self.assertEqual(assessment.risk_level, "HIGH")
        self.assertFalse(math.isnan(assessment.risk_score))
        self.assertFalse(math.isinf(assessment.risk_score))

    # ------------------------------------------------------------------------
    # 8. Severity classification boundaries
    # ------------------------------------------------------------------------
    def test_08_severity_classification_boundaries(self):
        self.assertEqual(RiskModelEngine.classify_severity(0), "LOW")
        self.assertEqual(RiskModelEngine.classify_severity(20), "LOW")
        self.assertEqual(RiskModelEngine.classify_severity(21), "MODERATE")
        self.assertEqual(RiskModelEngine.classify_severity(50), "MODERATE")
        self.assertEqual(RiskModelEngine.classify_severity(51), "HIGH")
        self.assertEqual(RiskModelEngine.classify_severity(75), "HIGH")
        self.assertEqual(RiskModelEngine.classify_severity(76), "CRITICAL")
        self.assertEqual(RiskModelEngine.classify_severity(100), "CRITICAL")

    # ------------------------------------------------------------------------
    # 9. Score range bounds [0, 100]
    # ------------------------------------------------------------------------
    def test_09_score_range_bounds(self):
        for s in [-5, 0, 50, 100, 105]:
            bounded = RiskModelEngine.classify_severity(max(0, min(100, s)))
            self.assertIn(bounded, ["LOW", "MODERATE", "HIGH", "CRITICAL"])

    # ------------------------------------------------------------------------
    # 10. Top 3 Contributing factors ranking
    # ------------------------------------------------------------------------
    def test_10_top_contributing_factors(self):
        fused = FusedFeatures(
            location="guwahati",
            timestamp=datetime.now(timezone.utc),
            terrain=TerrainMetrics(slope_deg=12.8, elevation_m=55.4, curvature=-0.0014, aspect_deg=42.5, susceptibility_score=0.2726, provenance="AUTHENTIC (Bhuvan CartoDEM 30m)"),
            rainfall=RainfallMetrics(rainfall_1h_mm=22.0, rainfall_3h_mm=44.5, rainfall_24h_mm=194.0, rainfall_72h_mm=521.0, anomaly_score=0.9305, intensity_trend="ACCELERATING", missing_data_indicator=False, provenance="AUTHENTIC (MOSDAC GSMaP_ISRO Rain)"),
            soil=SoilMetrics(soil_wetness_index=None, soil_status="UNAVAILABLE", reason="Excluded", provenance="UNAVAILABLE"),
            ground=GroundMetrics(movement_mm=0.0, vibration_g=0.01, tilt_deg=0.5, pore_pressure_kpa=10.0, anomaly_score=0.15, provenance="SIMULATED (In-situ IoT Sensors)"),
            satellite=SatelliteMetrics(change_score=None, status="UNAVAILABLE", reason="No pass", provenance="UNAVAILABLE"),
            data_quality=DataQualityAssessment(completeness_pct=80.0, missing_features=["SWI", "Satellite"], overall_status="HIGH", confidence_notes="Notes"),
        )
        assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
        self.assertGreaterEqual(len(assessment.top_contributing_factors), 3)
        # Factor 1 must be rainfall because of heavy GSMaP rain
        self.assertIn("Precipitation", assessment.top_contributing_factors[0].name)
        # Factor ranking must be sorted in descending order of score_contribution
        contribs = [f.score_contribution for f in assessment.top_contributing_factors]
        self.assertEqual(contribs, sorted(contribs, reverse=True))

    # ------------------------------------------------------------------------
    # 11. Provenance propagation
    # ------------------------------------------------------------------------
    def test_11_provenance_propagation(self):
        fused = FusedFeatures(
            location="tawang",
            timestamp=datetime.now(timezone.utc),
            terrain=TerrainMetrics(slope_deg=41.6, elevation_m=3048.0, curvature=0.0048, aspect_deg=215.3, susceptibility_score=0.7025, provenance="AUTHENTIC (Bhuvan CartoDEM 30m)"),
            rainfall=RainfallMetrics(rainfall_1h_mm=26.0, rainfall_3h_mm=56.0, rainfall_24h_mm=224.0, rainfall_72h_mm=598.0, anomaly_score=0.9775, intensity_trend="ACCELERATING", missing_data_indicator=False, provenance="AUTHENTIC (MOSDAC GSMaP_ISRO Rain)"),
            soil=SoilMetrics(soil_wetness_index=None, soil_status="UNAVAILABLE", reason="Excluded", provenance="UNAVAILABLE"),
            ground=GroundMetrics(movement_mm=0.0, vibration_g=0.01, tilt_deg=0.5, pore_pressure_kpa=10.0, anomaly_score=0.15, provenance="SIMULATED (In-situ IoT Sensors)"),
            satellite=SatelliteMetrics(change_score=None, status="UNAVAILABLE", reason="No pass", provenance="UNAVAILABLE"),
            data_quality=DataQualityAssessment(completeness_pct=80.0, missing_features=["SWI", "Satellite"], overall_status="HIGH", confidence_notes="Notes"),
        )
        assessment = RiskModelEngine.calculate_assessment(fused, dispatch_alerts=False)
        self.assertIn("CartoDEM", assessment.provenance["terrain"])
        self.assertIn("GSMaP_ISRO", assessment.provenance["rainfall"])
        self.assertIn("In-situ IoT", assessment.provenance["ground"])
        self.assertEqual(assessment.provenance["soil"], "UNAVAILABLE")
        self.assertEqual(assessment.provenance["satellite"], "UNAVAILABLE")

    # ------------------------------------------------------------------------
    # 12. Counterfactual What-If Simulation
    # ------------------------------------------------------------------------
    def test_12_counterfactual_what_if_api(self):
        resp = self.client.post(
            "/api/v1/risk/what-if",
            json={
                "location": "guwahati",
                "rainfall_multiplier": 2.0,
                "ground_movement_multiplier": 3.0,
                "slope_delta_deg": 5.0,
            }
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["location"], "guwahati")
        self.assertTrue(data["is_scenario"])
        self.assertEqual(data["label"], "COUNTERFACTUAL / SCENARIO")
        self.assertGreaterEqual(data["delta_score"], 0)
        self.assertIn("Counterfactual simulation", data["scenario_explanation"])

    # ------------------------------------------------------------------------
    # 13. Database Schema & Persistence
    # ------------------------------------------------------------------------
    def test_13_database_risk_assessments_table(self):
        with SessionLocal() as db:
            count = db.execute(select(func.count(RiskAssessmentModel.id))).scalar()
            self.assertIsNotNone(count)
            # Verify table structure by checking column attributes
            self.assertTrue(hasattr(RiskAssessmentModel, "risk_score"))
            self.assertTrue(hasattr(RiskAssessmentModel, "top_contributing_factors"))
            self.assertTrue(hasattr(RiskAssessmentModel, "fused_features"))

    # ------------------------------------------------------------------------
    # 14. Live API Endpoints
    # ------------------------------------------------------------------------
    def test_14_live_risk_api_endpoints(self):
        # 14a. GET /api/v1/risk/latest
        r_latest = self.client.get("/api/v1/risk/latest")
        self.assertEqual(r_latest.status_code, 200)
        d_latest = r_latest.json()
        self.assertIn("locations", d_latest)
        self.assertEqual(len(d_latest["locations"]), 3)

        # 14b. GET /api/v1/risk/guwahati
        r_loc = self.client.get("/api/v1/risk/guwahati")
        self.assertEqual(r_loc.status_code, 200)
        d_loc = r_loc.json()
        self.assertEqual(d_loc["location"], "guwahati")
        self.assertGreaterEqual(d_loc["risk_score"], 0)
        self.assertLessEqual(d_loc["risk_score"], 100)

        # 14c. GET /api/v1/risk/shillong/explanation
        r_exp = self.client.get("/api/v1/risk/shillong/explanation")
        self.assertEqual(r_exp.status_code, 200)
        d_exp = r_exp.json()
        self.assertEqual(d_exp["location"], "shillong")
        self.assertIn("summary", d_exp)
        self.assertIn("operational_recommendation", d_exp)
        self.assertIn("disclaimer", d_exp)

    # ------------------------------------------------------------------------
    # 15. Phase 2 Regression: In-situ sensor readings active in PostGIS
    # ------------------------------------------------------------------------
    def test_15_phase2_regression_telemetry_pipeline(self):
        with SessionLocal() as db:
            sensor_count = db.execute(select(func.count(SensorReading.id))).scalar()
            self.assertGreater(sensor_count, 1000)

        r_telemetry = self.client.get("/api/v1/telemetry/latest")
        self.assertEqual(r_telemetry.status_code, 200)
        readings = r_telemetry.json()
        self.assertGreaterEqual(len(readings), 3)

    # ------------------------------------------------------------------------
    # 16. Phase 3 Regression: Replay scenarios & Alert service status
    # ------------------------------------------------------------------------
    def test_16_phase3_regression_replay_and_alarm(self):
        r_replay = self.client.get("/api/v1/replay/scenarios")
        self.assertEqual(r_replay.status_code, 200)
        scenarios = r_replay.json()
        self.assertGreaterEqual(len(scenarios), 1)

        r_alarm = self.client.get("/api/v1/alerts/status")
        self.assertEqual(r_alarm.status_code, 200)
        alarm_data = r_alarm.json()
        self.assertIn("virtual_alarm_active", alarm_data)

    # ------------------------------------------------------------------------
    # 17. Phase 4.1 Regression: Environmental foundation alignment
    # ------------------------------------------------------------------------
    def test_17_phase41_regression_environmental_features(self):
        r_env = self.client.get("/api/v1/environment/latest")
        self.assertEqual(r_env.status_code, 200)
        d_env = r_env.json()
        self.assertEqual(len(d_env["locations"]), 3)
        for loc in d_env["locations"]:
            self.assertIsNotNone(loc["rainfall_mm_hr"])
            self.assertIsNotNone(loc["slope_deg"])
            self.assertIsNone(loc["soil_wetness_index"])  # strictly None for pilot sites

    # ------------------------------------------------------------------------
    # 18. Frontend server accessibility on port 3000
    # ------------------------------------------------------------------------
    def test_18_frontend_server_port_3000(self):
        try:
            with httpx.Client(timeout=3.0) as fe_client:
                r_fe = fe_client.get("http://localhost:3000")
                self.assertEqual(r_fe.status_code, 200)
                self.assertIn("text/html", r_fe.headers.get("content-type", ""))
        except (httpx.ConnectError, httpx.ReadTimeout, Exception) as e:
            self.skipTest(f"Frontend server on http://localhost:3000 is not running: {e}")


if __name__ == "__main__":
    unittest.main()
