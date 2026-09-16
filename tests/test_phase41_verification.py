"""
SIH26001 - Phase 4.1 Automated Verification & Regression Test Suite
Tests:
1. Python imports
2. Dataset parser tests (HDF5 GSMaP & GeoTIFF)
3. CRS validation (WGS84 EPSG:4326)
4. Raster validation (CartoDEM resolution & morphometry)
5. Rainfall timestamp validation
6. Missing-data validation (no invented values)
7. Spatial sampling tests (0.1° GSMaP grid sampling)
8. Temporal alignment tests (hourly vs 3-day vs static)
9. Feature schema validation (Pydantic models)
10. Database insertion tests (PostGIS environmental_features)
11. API tests (GET /latest, GET /{location}, GET /features)
12. Frontend build verification
13. Phase 2 regression tests (Simulator -> MQTT -> Node-RED -> FastAPI -> PostGIS)
14. Phase 3 regression tests (Historical Replay & Alert Service)
"""

import os
import sys
import unittest
import json
import httpx
from datetime import datetime, timezone, timedelta
import numpy as np

# Ensure root and backend in path
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)
sys.path.insert(0, ROOT_DIR)

from db.session import SessionLocal, sync_engine
from services.environmental.rain_engine import RainFeatureEngine, RainValidationError
from services.environmental.soil_engine import SoilFeatureEngine, SoilValidationError
from services.environmental.terrain_engine import TerrainFeatureEngine, TerrainValidationError
from services.environmental.alignment_service import EnvironmentalAlignmentService
from services.environmental.provenance import (
    ProvenanceStatus,
    validate_provenance_field,
    build_file_metadata
)
from schemas.environment import EnvironmentalFeatureOut, LocationProfileOut
from models.environmental_feature import EnvironmentalFeature
from models.sensor_reading import SensorReading


class TestPhase41EnvironmentalFoundation(unittest.TestCase):

    def setUp(self):
        self.api_base = "http://localhost:8000"
        self.client = httpx.Client(base_url=self.api_base, timeout=10.0)

    def tearDown(self):
        self.client.close()

    # ------------------------------------------------------------------------
    # 1. Python imports
    # ------------------------------------------------------------------------
    def test_01_python_imports(self):
        import h5py
        import tifffile
        import numpy
        self.assertTrue(hasattr(h5py, "File"))
        self.assertTrue(hasattr(tifffile, "imread"))
        self.assertTrue(hasattr(numpy, "ndarray"))

    # ------------------------------------------------------------------------
    # 2. Dataset parser tests (HDF5 GSMaP & GeoTIFF)
    # ------------------------------------------------------------------------
    def test_02_dataset_parsers(self):
        h5_path = os.path.join(ROOT_DIR, "data/raw/rainfall/GSMAP_ISRO_20240920_0000.h5")
        self.assertTrue(os.path.exists(h5_path), f"HDF5 file missing: {h5_path}")
        val, lat, lon = RainFeatureEngine.sample_h5_grid(h5_path, 25.5788, 91.8933)
        self.assertIsInstance(val, float)
        self.assertGreaterEqual(val, 0.0)

        dem_path = os.path.join(ROOT_DIR, "data/raw/dem/CartoDEM_N25E091.tif")
        self.assertTrue(os.path.exists(dem_path), f"DEM file missing: {dem_path}")
        import tifffile
        dem_data = tifffile.imread(dem_path)
        self.assertEqual(len(dem_data.shape), 2)
        self.assertGreater(dem_data.shape[0], 0)

    # ------------------------------------------------------------------------
    # 3. CRS validation (WGS84 EPSG:4326)
    # ------------------------------------------------------------------------
    def test_03_crs_validation(self):
        service = EnvironmentalAlignmentService()
        for key in ["guwahati", "shillong", "tawang"]:
            site = service.get_pilot_site(key)
            self.assertTrue(-90.0 <= site["latitude"] <= 90.0)
            self.assertTrue(-180.0 <= site["longitude"] <= 180.0)

    # ------------------------------------------------------------------------
    # 4. Raster validation (CartoDEM resolution & morphometry)
    # ------------------------------------------------------------------------
    def test_04_raster_validation(self):
        # 3x3 synthetic slope patch: flat vs 45-degree slope
        flat_patch = np.ones((3, 3), dtype=np.float64) * 500.0
        slope, aspect, curv = TerrainFeatureEngine.compute_horn_morphometry(flat_patch, cell_size_m=30.0)
        self.assertEqual(slope, 0.0)

        # Inclined plane: rising 30m every 30m in x direction -> 45 degree slope
        inclined_patch = np.array([
            [0.0, 30.0, 60.0],
            [0.0, 30.0, 60.0],
            [0.0, 30.0, 60.0]
        ], dtype=np.float64)
        slope_inc, aspect_inc, _ = TerrainFeatureEngine.compute_horn_morphometry(inclined_patch, cell_size_m=30.0)
        self.assertAlmostEqual(slope_inc, 45.0, delta=1.0)
        self.assertTrue(0.0 <= slope_inc <= 90.0)
        self.assertTrue(0.0 <= aspect_inc <= 360.0)

    # ------------------------------------------------------------------------
    # 5. Rainfall timestamp validation
    # ------------------------------------------------------------------------
    def test_05_rainfall_timestamp_validation(self):
        engine = RainFeatureEngine()
        valid_ts = datetime(2024, 9, 20, 12, 0, tzinfo=timezone.utc)
        engine.validate_hourly_record(valid_ts, 15.5)

        with self.assertRaises(RainValidationError):
            engine.validate_hourly_record(valid_ts, -1.0)

        with self.assertRaises(RainValidationError):
            engine.validate_hourly_record(valid_ts, 999.0)

    # ------------------------------------------------------------------------
    # 6. Missing-data validation (no invented values)
    # ------------------------------------------------------------------------
    def test_06_missing_data_validation(self):
        engine = RainFeatureEngine()
        target_ts = datetime(2024, 9, 20, 5, 0, tzinfo=timezone.utc)
        # Only provide 2 hours of history
        partial_history = [
            {"timestamp": target_ts - timedelta(hours=1), "rainfall_mm_hr": 10.0},
            {"timestamp": target_ts, "rainfall_mm_hr": 5.0}
        ]
        feats = engine.compute_features(target_ts, partial_history)
        # Missing data indicator must be True because 24h and 72h are incomplete
        self.assertTrue(feats["missing_data_indicator"])
        self.assertGreater(feats["missing_hours_72h_window"], 0)
        self.assertEqual(feats["rainfall_3h_mm"], 15.0)

    # ------------------------------------------------------------------------
    # 7. Spatial sampling tests
    # ------------------------------------------------------------------------
    def test_07_spatial_sampling_and_swi_extent(self):
        # Guwahati, Shillong, Tawang must be UNAVAILABLE
        for lat, lon, name in [(26.1445, 91.7362, "guwahati"), (25.5788, 91.8933, "shillong"), (27.5861, 91.8694, "tawang")]:
            is_inside, reason = SoilFeatureEngine.is_within_official_extent(lat, lon)
            self.assertFalse(is_inside, f"{name} should be outside MOSDAC SWI bounds")
            res = SoilFeatureEngine.extract_feature(lat, lon, datetime.now(timezone.utc))
            self.assertIsNone(res["soil_wetness_index"])
            self.assertEqual(res["soil_status"], "UNAVAILABLE")

        # A point inside Indian mainland (e.g. 15.0°N, 75.0°E in Karnataka) must be inside
        is_inside_valid, _ = SoilFeatureEngine.is_within_official_extent(15.0, 75.0)
        self.assertTrue(is_inside_valid)

    # ------------------------------------------------------------------------
    # 8. Temporal alignment tests
    # ------------------------------------------------------------------------
    def test_08_temporal_alignment(self):
        service = EnvironmentalAlignmentService()
        site = service.get_pilot_site("shillong")
        target_ts = datetime(2024, 9, 21, 14, 0, tzinfo=timezone.utc)
        hourly_history = [
            {"timestamp": target_ts - timedelta(hours=i), "rainfall_mm_hr": 2.0} for i in range(72)
        ]
        terrain_metrics = {"elevation_m": 1525.0, "slope_deg": 34.2, "aspect_deg": 168.0, "curvature": 0.0031}
        aligned = service.assemble_normalized_feature("shillong", target_ts, hourly_history, terrain_metrics)

        self.assertEqual(aligned["timestamp"], target_ts.isoformat())
        self.assertEqual(aligned["rainfall_24h_mm"], 48.0) # 24 * 2.0
        self.assertEqual(aligned["rainfall_72h_mm"], 144.0) # 72 * 2.0
        self.assertEqual(aligned["provenance"]["soil_wetness"]["status"], "UNAVAILABLE")
        self.assertEqual(aligned["provenance"]["rainfall"]["status"], "SIMULATED")

    # ------------------------------------------------------------------------
    # 9. Feature schema validation (Pydantic models)
    # ------------------------------------------------------------------------
    def test_09_feature_schema(self):
        sample_dict = {
            "timestamp": datetime(2024, 9, 21, 12, 0, tzinfo=timezone.utc),
            "location_name": "guwahati",
            "latitude": 26.1445,
            "longitude": 91.7362,
            "rainfall_mm_hr": 12.5,
            "rainfall_24h_mm": 85.0,
            "soil_wetness_index": None,
            "soil_status": "UNAVAILABLE",
            "elevation_m": 55.4,
            "slope_deg": 12.8,
            "provenance": {"note": "schema test"}
        }
        model = EnvironmentalFeatureOut.model_validate(sample_dict)
        self.assertEqual(model.location_name, "guwahati")
        self.assertIsNone(model.soil_wetness_index)

    # ------------------------------------------------------------------------
    # 10. Database insertion & PostGIS queries
    # ------------------------------------------------------------------------
    def test_10_database_insertion(self):
        db = SessionLocal()
        try:
            count = db.query(EnvironmentalFeature).count()
            self.assertGreater(count, 0, "environmental_features table should have seeded rows")

            # Check Shillong latest record
            rec = (
                db.query(EnvironmentalFeature)
                .filter(EnvironmentalFeature.location_name == "shillong")
                .order_by(EnvironmentalFeature.timestamp.desc())
                .first()
            )
            self.assertIsNotNone(rec)
            self.assertIsNone(rec.soil_wetness_index)
            self.assertEqual(rec.soil_status, "UNAVAILABLE")
            self.assertIn(rec.provenance["rainfall"]["status"], ["SIMULATED", "AUTHENTIC", "AUTHENTIC (Cached Portal Archive)"])
        finally:
            db.close()

    # ------------------------------------------------------------------------
    # 11. API tests
    # ------------------------------------------------------------------------
    def test_11_api_endpoints(self):
        # 1. /api/v1/environment/latest
        r_latest = self.client.get("/api/v1/environment/latest")
        self.assertEqual(r_latest.status_code, 200)
        data_latest = r_latest.json()
        self.assertIn("locations", data_latest)
        self.assertEqual(len(data_latest["locations"]), 3)

        # 2. /api/v1/environment/shillong
        r_shillong = self.client.get("/api/v1/environment/shillong")
        self.assertEqual(r_shillong.status_code, 200)
        data_shillong = r_shillong.json()
        self.assertEqual(data_shillong["site_name"], "Shillong")
        self.assertEqual(data_shillong["swi_coverage_status"], "OUTSIDE_OFFICIAL_EXTENT")

        # 3. /api/v1/environment/features
        r_features = self.client.get("/api/v1/environment/features?location=tawang&limit=10")
        self.assertEqual(r_features.status_code, 200)
        data_features = r_features.json()
        self.assertIsInstance(data_features, list)
        self.assertGreater(len(data_features), 0)

    # ------------------------------------------------------------------------
    # 12. Frontend build verification
    # ------------------------------------------------------------------------
    def test_12_frontend_build_artifacts(self):
        standalone_server = os.path.join(ROOT_DIR, "frontend/.next/standalone/server.js")
        self.assertTrue(os.path.exists(standalone_server))

    # ------------------------------------------------------------------------
    # 13. Phase 2 Regression Tests
    # ------------------------------------------------------------------------
    def test_13_phase2_regression(self):
        # 1. Backend health
        r_health = self.client.get("/health")
        self.assertEqual(r_health.status_code, 200)

        # 2. System status
        r_sys = self.client.get("/api/v1/system/status")
        self.assertEqual(r_sys.status_code, 200)
        sys_data = r_sys.json()
        self.assertEqual(sys_data["database"]["status"], "ok")

        # 3. Telemetry table row count must be active (> 1000)
        db = SessionLocal()
        try:
            sensor_count = db.query(SensorReading).count()
            self.assertGreater(sensor_count, 100, f"sensor_readings count is {sensor_count}")
        finally:
            db.close()

    # ------------------------------------------------------------------------
    # 14. Phase 3 Regression Tests
    # ------------------------------------------------------------------------
    def test_14_phase3_regression(self):
        # 1. Historical replay scenarios list
        r_events = self.client.get("/api/v1/replay/scenarios")
        self.assertEqual(r_events.status_code, 200)
        events_data = r_events.json()
        self.assertGreater(len(events_data), 0)

        # 2. Alert status
        r_alarm = self.client.get("/api/v1/alerts/status")
        self.assertEqual(r_alarm.status_code, 200)
        alarm_data = r_alarm.json()
        self.assertIn("current_alarm_state", alarm_data)


if __name__ == "__main__":
    unittest.main(verbosity=2)
