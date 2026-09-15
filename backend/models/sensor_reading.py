from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, BigInteger
from sqlalchemy.sql import func
from geoalchemy2 import Geometry

from . import Base


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(BigInteger, primary_key=True, index=True)
    sensor_id = Column(String(50), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    
    # Spatial location (PostGIS Point, WGS84)
    location = Column(Geometry(geometry_type='POINT', srid=4326), nullable=False)
    
    # Environmental measurements
    rainfall_mm_hr = Column(Float, nullable=True)
    soil_moisture_pct = Column(Float, nullable=True)
    pore_pressure_kpa = Column(Float, nullable=True)
    ground_movement_mm = Column(Float, nullable=True)
    vibration_g = Column(Float, nullable=True)
    tilt_deg = Column(Float, nullable=True)
    temperature_c = Column(Float, nullable=True)
    humidity_pct = Column(Float, nullable=True)
    
    # Metadata
    scenario = Column(String(50), default="unspecified")
    source = Column(String(50), default="unknown")
    quality_flag = Column(String(20), default="valid")
    
    # DB timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
