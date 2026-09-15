"""
SIH26001 - Risk Assessment Model
Maps to public.risk_assessments table in PostgreSQL / PostGIS.
"""

from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, BigInteger, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from geoalchemy2 import Geometry

from . import Base


class RiskAssessmentModel(Base):
    __tablename__ = "risk_assessments"

    id = Column(BigInteger, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    location_name = Column(String(50), nullable=False, index=True)
    
    # PostGIS Point geometry (WGS84, SRID 4326)
    location = Column(Geometry(geometry_type="POINT", srid=4326), nullable=False)

    risk_score = Column(Integer, nullable=False)
    risk_level = Column(String(20), nullable=False)
    trend = Column(String(30), nullable=False)

    assessment_quality = Column(String(30), nullable=False)
    data_completeness = Column(Float, nullable=False)

    top_contributing_factors = Column(JSONB, nullable=False)
    fused_features = Column(JSONB, nullable=False)
    provenance = Column(JSONB, nullable=False)

    model_version = Column(String(50), nullable=False)
    explanation = Column(Text, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
