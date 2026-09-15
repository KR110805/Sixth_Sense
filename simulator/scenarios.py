import random
from datetime import datetime, timezone
from models import SensorTelemetry

class ScenarioGenerator:
    def __init__(self, scenario: str, sensor_failure: bool = False):
        self.scenario = scenario
        self.sensor_failure = sensor_failure
        self.tick = 0
        
        # Base realistic values
        self.base_state = {
            "rainfall_mm_hr": 5.0,
            "soil_moisture_pct": 35.0,
            "pore_pressure_kpa": 10.0,
            "ground_movement_mm": 0.0,
            "vibration_g": 0.01,
            "tilt_deg": 0.5,
            "temperature_c": 22.0,
            "humidity_pct": 75.0,
        }

    def _add_noise(self, val: float, variance: float) -> float:
        return max(0.0, val + random.uniform(-variance, variance))

    def generate(self, sensor: dict) -> SensorTelemetry:
        self.tick += 1
        state = self.base_state.copy()
        
        if self.scenario == "normal":
            state["rainfall_mm_hr"] = self._add_noise(5.0, 2.0)
            state["soil_moisture_pct"] = self._add_noise(35.0, 2.0)
            
        elif self.scenario == "heavy_rain":
            # Progressively increase rainfall and soil moisture
            progression = min(1.0, self.tick / 20.0)
            state["rainfall_mm_hr"] = self._add_noise(5.0 + (40.0 * progression), 5.0)
            state["soil_moisture_pct"] = self._add_noise(35.0 + (35.0 * progression), 3.0)
            
        elif self.scenario == "slope_instability":
            # High rain + starting to move
            state["rainfall_mm_hr"] = self._add_noise(60.0, 10.0)
            state["soil_moisture_pct"] = self._add_noise(75.0, 5.0)
            progression = min(1.0, self.tick / 15.0)
            state["ground_movement_mm"] = self._add_noise(0.0 + (9.0 * progression), 1.0)
            state["tilt_deg"] = self._add_noise(0.5 + (7.5 * progression), 0.5)
            
        elif self.scenario == "landslide_event":
            # Peak chaotic values
            state["rainfall_mm_hr"] = self._add_noise(70.0, 15.0)
            state["soil_moisture_pct"] = self._add_noise(85.0, 5.0)
            state["ground_movement_mm"] = self._add_noise(15.0, 5.0)
            state["tilt_deg"] = self._add_noise(12.0, 3.0)
            state["vibration_g"] = self._add_noise(0.5, 0.2)
            
        # Simulate sensor failure (null outputs)
        if self.sensor_failure and random.random() < 0.2:
            state["rainfall_mm_hr"] = None
            state["soil_moisture_pct"] = None

        return SensorTelemetry(
            sensor_id=sensor["id"],
            timestamp=datetime.now(timezone.utc),
            latitude=sensor["lat"],
            longitude=sensor["lon"],
            scenario=self.scenario,
            **state
        )
