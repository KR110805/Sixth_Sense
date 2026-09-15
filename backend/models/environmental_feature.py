from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, BigInteger
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from geoalchemy2 import Geometry

from . import Base


class EnvironmentalFeature(Base):
    __tablename__ = "environmental_features"

    id = Column(BigInteger, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    
    # PostGIS Point geometry (WGS84, SRID 4326)
    location = Column(Geometry(geometry_type='POINT', srid=4326), nullable=False)
    location_name = Column(String(50), nullable=False, index=True)

    # Rainfall metrics
    rainfall_mm_hr = Column(Float, nullable=True)
    rainfall_3h_mm = Column(Float, nullable=True)
    rainfall_6h_mm = Column(Float, nullable=True)
    rainfall_24h_mm = Column(Float, nullable=True)
    rainfall_72h_mm = Column(Float, nullable=True)

    # Soil Wetness Index
    soil_wetness_index = Column(Float, nullable=True)
    soil_status = Column(String(50), nullable=False, default="UNAVAILABLE")

    # Terrain attributes derived from DEM
    elevation_m = Column(Float, nullable=True)
    slope_deg = Column(Float, nullable=True)
    aspect_deg = Column(Float, nullable=True)
    curvature = Column(Float, nullable=True)

    # Dataset provenance metadata
    provenance = Column(JSONB, nullable=False)

    # DB timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
