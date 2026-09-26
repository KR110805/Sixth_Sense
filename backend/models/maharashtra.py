"""
SIH26001 - Maharashtra Disaster Intelligence & Operations Center
SQLAlchemy ORM Models for Maharashtra State Operations:
- Divisions & Districts (36 Administrative Boundaries)
- Multi-Agency Live Data Sources (IMD, CWC, WRD, GSDA, MOSDAC, INCOIS)
- Weather Observations & Hydrology (River Gauges, Reservoirs)
- Incidents & Field Ground-Truth Reports
- Independent Maharashtra Risk Evaluations
- Comprehensive Operational Audit Logging
"""

from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, DateTime, ForeignKey, BigInteger
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from geoalchemy2 import Geometry

from . import Base


class Division(Base):
    __tablename__ = "divisions"

    id = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False, unique=True)
    headquarters = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), default=func.now())


class District(Base):
    __tablename__ = "districts"

    id = Column(String(50), primary_key=True)
    division_id = Column(String(50), ForeignKey("divisions.id", ondelete="SET NULL"), nullable=True, index=True)
    name = Column(String(100), nullable=False)
    marathi_name = Column(String(100), nullable=False)
    headquarters = Column(String(100), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    population_approx = Column(String(50), nullable=True)
    area_sq_km = Column(Float, nullable=True)
    primary_hazards = Column(JSONB, default=list)
    is_pilot_monitored = Column(Boolean, default=False)
    hazard_vulnerability = Column(String(20), default="MODERATE")
    default_risk_level = Column(String(20), default="NORMAL")
    default_risk_score = Column(Integer, default=20)
    road_access = Column(String(30), default="NORMAL")
    resource_pressure = Column(String(30), default="NORMAL")
    weather_summary = Column(Text, nullable=True)
    major_corridor = Column(String(150), nullable=True)
    assigned_sdrf_force = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class DataSourceModel(Base):
    __tablename__ = "data_sources"

    id = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    code = Column(String(50), nullable=False, unique=True)
    agency = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False)  # WEATHER, HYDROLOGY, SEISMIC, SATELLITE, INFRASTRUCTURE
    protocol = Column(String(20), default="REST")
    frequency_seconds = Column(Integer, default=900)
    endpoint = Column(String(255), nullable=True)
    auth_type = Column(String(50), default="API_KEY")
    status = Column(String(30), default="UNAVAILABLE", nullable=False)  # AUTHENTIC, UNAVAILABLE, DEGRADED
    latency_ms = Column(Integer, nullable=True)
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    failure_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=func.now())


class WeatherObservation(Base):
    __tablename__ = "weather_observations"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="CASCADE"), nullable=False, index=True)
    station_id = Column(String(50), nullable=True)
    rainfall_1h_mm = Column(Float, nullable=True)
    rainfall_24h_mm = Column(Float, nullable=True)
    temperature_c = Column(Float, nullable=True)
    humidity_pct = Column(Float, nullable=True)
    wind_speed_kmh = Column(Float, nullable=True)
    warning_color = Column(String(30), default="GREEN_NORMAL")
    source = Column(String(50), default="IMD", nullable=False)
    provenance = Column(String(50), default="AUTHENTIC", nullable=False)
    observed_at = Column(DateTime(timezone=True), nullable=False)
    retrieved_at = Column(DateTime(timezone=True), default=func.now())


class RiverGauge(Base):
    __tablename__ = "river_gauges"

    id = Column(String(50), primary_key=True)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="SET NULL"), nullable=True)
    station_name = Column(String(100), nullable=False)
    river_name = Column(String(100), nullable=False)
    basin = Column(String(100), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    current_level_m = Column(Float, nullable=True)
    warning_level_m = Column(Float, nullable=True)
    danger_level_m = Column(Float, nullable=True)
    status = Column(String(30), default="NORMAL")  # NORMAL, ABOVE_WARNING, ABOVE_DANGER
    source = Column(String(50), default="CWC")
    provenance = Column(String(50), default="AUTHENTIC")
    observed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=func.now())


class Reservoir(Base):
    __tablename__ = "reservoirs"

    id = Column(String(50), primary_key=True)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(100), nullable=False)
    gross_capacity_tmc = Column(Float, nullable=True)
    current_storage_tmc = Column(Float, nullable=True)
    storage_pct = Column(Float, nullable=True)
    inflow_cusecs = Column(Float, nullable=True)
    discharge_cusecs = Column(Float, nullable=True)
    status = Column(String(30), default="NORMAL")
    source = Column(String(50), default="WRD_MAHARASHTRA")
    provenance = Column(String(50), default="AUTHENTIC")
    updated_at = Column(DateTime(timezone=True), default=func.now())


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(50), primary_key=True)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="RESTRICT"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    hazard_type = Column(String(50), nullable=False)
    severity = Column(String(20), default="MODERATE", nullable=False)
    stage = Column(String(30), default="REPORTED", nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    location_name = Column(String(150), nullable=True)
    reporter_type = Column(String(50), default="CITIZEN")
    description = Column(Text, nullable=True)
    affected_population = Column(Integer, default=0)
    casualties_count = Column(Integer, default=0)
    dispatched_teams = Column(JSONB, default=list)
    reported_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class FieldReport(Base):
    __tablename__ = "field_reports"

    id = Column(String(50), primary_key=True)
    incident_id = Column(String(50), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="CASCADE"), nullable=False)
    officer_name = Column(String(100), nullable=False)
    agency = Column(String(100), nullable=False)
    notes = Column(Text, nullable=False)
    status = Column(String(30), default="SUBMITTED")  # SUBMITTED, VERIFIED, REJECTED
    media_urls = Column(JSONB, default=list)
    reported_at = Column(DateTime(timezone=True), default=func.now())


class MaharashtraRiskEvaluation(Base):
    __tablename__ = "maharashtra_risk_evaluations"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    district_id = Column(String(50), ForeignKey("districts.id", ondelete="CASCADE"), nullable=False, index=True)
    risk_score = Column(Integer, nullable=False)
    risk_level = Column(String(20), nullable=False)
    trend = Column(String(30), default="STABLE")
    dominant_hazard = Column(String(50), nullable=True)
    weather_score = Column(Float, nullable=True)
    hydrology_score = Column(Float, nullable=True)
    vulnerability_score = Column(Float, nullable=True)
    historical_score = Column(Float, nullable=True)
    contributing_factors = Column(JSONB, default=list)
    provenance = Column(JSONB, default=dict)
    evaluated_at = Column(DateTime(timezone=True), default=func.now(), index=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    actor_id = Column(String(100), nullable=False, index=True)
    actor_role = Column(String(50), nullable=False)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(50), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details = Column(JSONB, default=dict)
    ip_address = Column(String(45), nullable=True)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True)
