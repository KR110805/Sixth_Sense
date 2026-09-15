from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class SensorTelemetry(BaseModel):
    """
    Standardized telemetry payload received from Node-RED.
    Matches the schema expected for the SIH26001 Phase 2 pipeline.
    """
    sensor_id: str = Field(..., description="Unique identifier for the sensor node")
    timestamp: datetime = Field(..., description="ISO-8601 timestamp of the reading")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="WGS84 latitude")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="WGS84 longitude")
    
    # Environmental Data (Nullable for partial reports)
    rainfall_mm_hr: Optional[float] = Field(None, ge=0.0, description="Rainfall intensity in mm/hr")
    soil_moisture_pct: Optional[float] = Field(None, ge=0.0, le=100.0, description="Soil volumetric water content %")
    pore_pressure_kpa: Optional[float] = Field(None, description="Pore water pressure in kPa")
    ground_movement_mm: Optional[float] = Field(None, ge=0.0, description="Ground displacement in mm")
    vibration_g: Optional[float] = Field(None, ge=0.0, description="Vibration amplitude in g")
    tilt_deg: Optional[float] = Field(None, ge=0.0, description="Inclinometer tilt in degrees")
    temperature_c: Optional[float] = Field(None, description="Ambient temperature in Celsius")
    humidity_pct: Optional[float] = Field(None, ge=0.0, le=100.0, description="Relative humidity %")
    
    # Metadata
    scenario: str = Field("unspecified", description="Simulation scenario identifier")
    source: str = Field("unknown", description="Source of the data (e.g., python_simulator)")
    received_at: Optional[datetime] = Field(None, description="Timestamp added by Node-RED")


class TelemetryAcceptedResponse(BaseModel):
    """Response returned upon successful ingestion of a telemetry reading."""
    accepted: bool = True
    reading_id: int
    sensor_id: str
    timestamp: datetime
    message: str = "Telemetry recorded successfully"


class TelemetryReadingOut(SensorTelemetry):
    """Full database representation of a reading, including ID and server-side metadata."""
    id: int
    quality_flag: str
    created_at: datetime
    
    class Config:
        from_attributes = True
