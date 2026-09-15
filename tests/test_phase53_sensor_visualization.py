"""
Phase 5.3 — Three.js Sensor Intelligence Visualization Test Suite

Verifies:
1. Telemetry maps deterministically to visual state (identical input produces identical output)
2. Rainfall mapping increases monotonically with rainfall intensity (0 mm/h -> 0 particles)
3. Ground movement mapping increases monotonically with displacement
4. Vibration mapping increases monotonically with g-force amplitude
5. Unavailable soil moisture does not become zero
6. Stale telemetry produces stale state
7. Anomaly state is preserved from quality flags
8. Missing telemetry is not fabricated (offline defaults remain None)
9. Risk level does not alter physical sensor telemetry
10. Sensor IDs are strictly preserved
11. Coordinates are strictly preserved
12. Visual mapping contains no random telemetry generation
"""

import math
import unittest
from datetime import datetime, timezone

from services.sensor_visual_mapping import (
    SensorVisualState,
    calculate_rainfall_visuals,
    calculate_movement_visuals,
    calculate_vibration_visuals,
    calculate_tilt_visuals,
    telemetry_to_visual_state,
)


class TestPhase53SensorVisualization(unittest.TestCase):
    def setUp(self):
        self.sample_config = {
            "key": "tawang",
            "name": "Tawang",
            "sensor_id": "NODE-TWA-03",
            "latitude": 27.5861,
            "longitude": 91.8694,
            "elevation_m": 3048.0,
            "slope_deg": 41.6,
        }

        self.sample_telemetry = {
            "sensor_id": "NODE-TWA-03",
            "timestamp": "2026-09-10T09:30:00Z",
            "latitude": 27.5861,
            "longitude": 91.8694,
            "rainfall_mm_hr": 26.5,
            "soil_moisture_pct": None,  # Explicitly unavailable
            "pore_pressure_kpa": 42.0,
            "ground_movement_mm": 3.4,
            "vibration_g": 0.038,
            "tilt_deg": 2.1,
            "temperature_c": 14.5,
            "humidity_pct": 82.0,
            "quality_flag": "NORMAL",
            "scenario": "heavy_rain",
            "source": "python_simulator",
        }

    # Test 1: Telemetry maps deterministically to visual state
    def test_01_telemetry_maps_deterministically_to_visual_state(self):
        state1 = telemetry_to_visual_state(self.sample_telemetry, self.sample_config)
        state2 = telemetry_to_visual_state(self.sample_telemetry, self.sample_config)

        self.assertEqual(state1.rainfall_intensity, state2.rainfall_intensity)
        self.assertEqual(state1.rainfall_particle_count, state2.rainfall_particle_count)
        self.assertEqual(state1.movement_vector_length, state2.movement_vector_length)
        self.assertEqual(state1.vibration_ripple_amplitude, state2.vibration_ripple_amplitude)
        self.assertEqual(state1.mast_tilt_rad, state2.mast_tilt_rad)
        self.assertEqual(state1.model_dump(), state2.model_dump())

    # Test 2: Rainfall mapping increases monotonically
    def test_02_rainfall_mapping_increases_monotonically(self):
        # 0 mm/hr -> 0 particles, 0 intensity
        int_0, count_0 = calculate_rainfall_visuals(0.0)
        self.assertEqual(int_0, 0.0)
        self.assertEqual(count_0, 0)

        # None -> 0 particles
        int_none, count_none = calculate_rainfall_visuals(None)
        self.assertEqual(int_none, 0.0)
        self.assertEqual(count_none, 0)

        # Monotonicity test
        rain_values = [5.0, 15.0, 25.0, 35.0, 50.0, 75.0]
        prev_int = -1.0
        prev_count = -1

        for r in rain_values:
            cur_int, cur_count = calculate_rainfall_visuals(r)
            self.assertGreaterEqual(cur_int, prev_int)
            self.assertGreaterEqual(cur_count, prev_count)
            prev_int = cur_int
            prev_count = cur_count

        # Bound checks
        self.assertLessEqual(prev_int, 1.0)
        self.assertLessEqual(prev_count, 1200)

    # Test 3: Ground movement mapping increases monotonically
    def test_03_movement_mapping_increases_monotonically(self):
        int_0, vec_0 = calculate_movement_visuals(0.0)
        self.assertEqual(int_0, 0.0)
        self.assertEqual(vec_0, 0.2)

        int_none, vec_none = calculate_movement_visuals(None)
        self.assertEqual(int_none, 0.0)
        self.assertEqual(vec_none, 0.2)

        movement_values = [1.0, 5.0, 12.0, 25.0, 40.0]
        prev_int = -1.0
        prev_vec = -1.0

        for m in movement_values:
            cur_int, cur_vec = calculate_movement_visuals(m)
            self.assertGreaterEqual(cur_int, prev_int)
            self.assertGreaterEqual(cur_vec, prev_vec)
            prev_int = cur_int
            prev_vec = cur_vec

        self.assertLessEqual(prev_int, 1.0)
        self.assertLessEqual(prev_vec, 3.0)

    # Test 4: Vibration mapping increases monotonically
    def test_04_vibration_mapping_increases_monotonically(self):
        int_0, amp_0, spd_0 = calculate_vibration_visuals(0.0)
        self.assertEqual(int_0, 0.0)
        self.assertEqual(amp_0, 0.05)
        self.assertEqual(spd_0, 0.5)

        vib_values = [0.01, 0.05, 0.10, 0.15, 0.30]
        prev_int = -1.0
        prev_amp = -1.0
        prev_spd = -1.0

        for v in vib_values:
            cur_int, cur_amp, cur_spd = calculate_vibration_visuals(v)
            self.assertGreaterEqual(cur_int, prev_int)
            self.assertGreaterEqual(cur_amp, prev_amp)
            self.assertGreaterEqual(cur_spd, prev_spd)
            prev_int = cur_int
            prev_amp = cur_amp
            prev_spd = cur_spd

        self.assertLessEqual(prev_int, 1.0)
        self.assertLessEqual(prev_amp, 1.5)
        self.assertLessEqual(prev_spd, 3.0)

    # Test 5: Unavailable soil moisture does not become zero
    def test_05_unavailable_soil_moisture_does_not_become_zero(self):
        state = telemetry_to_visual_state(self.sample_telemetry, self.sample_config)
        self.assertIsNone(state.soil_moisture_pct)
        self.assertNotEqual(state.soil_moisture_pct, 0.0)

    # Test 6: Stale telemetry produces stale state
    def test_06_stale_telemetry_produces_stale_state(self):
        state = telemetry_to_visual_state(self.sample_telemetry, self.sample_config, is_stale=True)
        self.assertEqual(state.status, "STALE")
        self.assertTrue(state.is_stale)
        # Values must remain preserved, not wiped
        self.assertEqual(state.rainfall_mm_hr, 26.5)
        self.assertEqual(state.ground_movement_mm, 3.4)

    # Test 7: Anomaly state is preserved
    def test_07_anomaly_state_is_preserved(self):
        telemetry = dict(self.sample_telemetry)
        telemetry["quality_flag"] = "ANOMALY"
        state = telemetry_to_visual_state(telemetry, self.sample_config)
        self.assertEqual(state.status, "ANOMALY")
        self.assertTrue(state.is_anomaly)

    # Test 8: Missing telemetry is not fabricated
    def test_08_missing_telemetry_is_not_fabricated(self):
        state = telemetry_to_visual_state(None, self.sample_config)
        self.assertEqual(state.status, "OFFLINE")
        self.assertTrue(state.is_stale)
        self.assertIsNone(state.rainfall_mm_hr)
        self.assertIsNone(state.ground_movement_mm)
        self.assertIsNone(state.vibration_g)
        self.assertIsNone(state.soil_moisture_pct)
        self.assertEqual(state.rainfall_particle_count, 0)
        self.assertEqual(state.movement_vector_length, 0.2)

    # Test 9: Risk does not become sensor telemetry
    def test_09_risk_does_not_become_sensor_telemetry(self):
        state = telemetry_to_visual_state(
            self.sample_telemetry,
            self.sample_config,
            risk_level="CRITICAL",
        )
        self.assertEqual(state.risk_level, "CRITICAL")
        # Physical readings must match input exactly, not distorted by risk score
        self.assertEqual(state.rainfall_mm_hr, 26.5)
        self.assertEqual(state.ground_movement_mm, 3.4)
        self.assertEqual(state.vibration_g, 0.038)

    # Test 10: Sensor IDs are preserved
    def test_10_sensor_ids_are_preserved(self):
        state = telemetry_to_visual_state(self.sample_telemetry, self.sample_config)
        self.assertEqual(state.sensor_id, "NODE-TWA-03")

    # Test 11: Coordinates are preserved
    def test_11_coordinates_are_preserved(self):
        state = telemetry_to_visual_state(self.sample_telemetry, self.sample_config)
        self.assertEqual(state.latitude, 27.5861)
        self.assertEqual(state.longitude, 91.8694)
        self.assertEqual(state.elevation_m, 3048.0)

    # Test 12: Visual mapping contains no random telemetry generation
    def test_12_visual_mapping_contains_no_random_telemetry_generation(self):
        # Repeated calls with identical inputs must produce 100% identical outputs
        first_dump = telemetry_to_visual_state(self.sample_telemetry, self.sample_config).model_dump()
        for _ in range(50):
            cur_dump = telemetry_to_visual_state(self.sample_telemetry, self.sample_config).model_dump()
            self.assertEqual(first_dump, cur_dump)

    # Test 13: Tilt conversion correctness (degrees → radians, clamping)
    def test_13_tilt_conversion_correctness(self):
        # 0 -> 0
        self.assertEqual(calculate_tilt_visuals(0.0), 0.0)
        # None -> 0
        self.assertEqual(calculate_tilt_visuals(None), 0.0)
        
        # Exact conversion: 10 degrees -> 10 * pi / 180 = 0.17453...
        self.assertAlmostEqual(calculate_tilt_visuals(10.0), 10.0 * math.pi / 180.0, places=5)
        self.assertAlmostEqual(calculate_tilt_visuals(-10.0), -10.0 * math.pi / 180.0, places=5)
        
        # Clamping at 30 degrees (0.52359 radians)
        self.assertAlmostEqual(calculate_tilt_visuals(45.0), 30.0 * math.pi / 180.0, places=5)
        self.assertAlmostEqual(calculate_tilt_visuals(-45.0), -30.0 * math.pi / 180.0, places=5)

    # Test 14: Missing channels remain unavailable (comprehensive check for all fields)
    def test_14_missing_channels_remain_unavailable(self):
        telemetry = dict(self.sample_telemetry)
        # Set explicitly to None
        for key in ["rainfall_mm_hr", "soil_moisture_pct", "pore_pressure_kpa", 
                    "ground_movement_mm", "vibration_g", "tilt_deg", 
                    "temperature_c", "humidity_pct"]:
            telemetry[key] = None
            
        state = telemetry_to_visual_state(telemetry, self.sample_config)
        
        # Ensure they are None, not 0.0 or fabricated defaults
        self.assertIsNone(state.rainfall_mm_hr)
        self.assertIsNone(state.soil_moisture_pct)
        self.assertIsNone(state.pore_pressure_kpa)
        self.assertIsNone(state.ground_movement_mm)
        self.assertIsNone(state.vibration_g)
        self.assertIsNone(state.tilt_deg)
        self.assertIsNone(state.temperature_c)
        self.assertIsNone(state.humidity_pct)
        
    # Test 15: Frontend source inspection tests for prohibited patterns
    def test_15_frontend_source_inspection_tests(self):
        import os
        frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend", "components", "sensors")
        
        if not os.path.exists(frontend_dir):
            self.skipTest("Frontend directory not found, skipping source inspection.")
            
        prohibited_patterns = [
            "Math.random()",
            "setInterval(",
            "fake telemetry",
            "mock telemetry generation"
        ]
        
        # Whitelist files if legitimate use exists, none expected for fake data
        allowed_files = []
        
        for root, dirs, files in os.walk(frontend_dir):
            for file in files:
                if file.endswith((".ts", ".tsx")):
                    if file in allowed_files: continue
                    filepath = os.path.join(root, file)
                    with open(filepath, "r", encoding="utf-8") as f:
                        content = f.read()
                        
                    for pattern in prohibited_patterns:
                        self.assertNotIn(
                            pattern, 
                            content, 
                            f"Prohibited pattern '{pattern}' found in {file}. Violation of Phase 5.3 strict data rules."
                        )



if __name__ == "__main__":
    unittest.main()
