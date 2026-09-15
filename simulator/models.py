from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class SensorTelemetry(BaseModel):
    """
    Simulator-side telemetry payload. Mirrors the backend schema.
    """
    sensor_id: str
    timestamp: datetime
    latitude: float
    longitude: float
    
    rainfall_mm_hr: Optional[float] = None
    soil_moisture_pct: Optional[float] = None
    pore_pressure_kpa: Optional[float] = None
    ground_movement_mm: Optional[float] = None
    vibration_g: Optional[float] = None
    tilt_deg: Optional[float] = None
    temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None
    
    scenario: str
    source: str = "python_simulator"
