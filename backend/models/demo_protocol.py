"""
SIH26001 - SQLAlchemy ORM Models for Pune Multi-Role Mobile Disaster Response & Demo Protocol
Tables:
- demo_scenarios
- citizen_sos
- police_tasks
- rescue_missions
- protocol_events
"""

from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, DateTime, BigInteger, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from geoalchemy2 import Geometry

from . import Base


class DemoScenarioModel(Base):
    __tablename__ = "demo_scenarios"

    id = Column(String(50), primary_key=True)
    incident_id = Column(String(50), nullable=False, index=True)
    disaster_type = Column(String(50), nullable=False)
    location_name = Column(String(100), nullable=False)
    district_id = Column(String(50), default="pune", nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius_meters = Column(Float, default=2500.0)
    severity = Column(String(20), default="CRITICAL")
    affected_population = Column(Integer, default=1000)
    trapped_people = Column(Integer, default=25)
    crowd_density = Column(String(20), default="HIGH")
    road_conditions = Column(String(30), default="PARTIALLY_BLOCKED")
    weather_summary = Column(Text, nullable=True)
    status = Column(String(20), default="IDLE", index=True)  # IDLE, RUNNING, PAUSED, RESOLVED, RESET
    started_at = Column(DateTime(timezone=True), nullable=True)
    paused_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    provenance = Column(String(50), default="SIMULATED", nullable=False)
    metrics = Column(JSONB, default=dict)
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class CitizenSosModel(Base):
    __tablename__ = "citizen_sos"

    id = Column(String(50), primary_key=True)
    scenario_id = Column(String(50), nullable=False, index=True)
    incident_id = Column(String(50), nullable=False, index=True)
    citizen_id = Column(String(50), nullable=False, index=True)
    citizen_name = Column(String(100), default="Anonymous Citizen")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    location_name = Column(String(150), nullable=False)
    severity = Column(String(20), default="HIGH")
    status = Column(String(30), default="REPORTED", index=True)  # REPORTED, VERIFYING, CONFIRMED, ASSIGNED, RESPONDING, RESOLVED
    trapped_count = Column(Integer, default=1)
    details = Column(Text, nullable=True)
    provenance = Column(String(50), default="SIMULATED", nullable=False)
    reported_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class PoliceTaskModel(Base):
    __tablename__ = "police_tasks"

    id = Column(String(50), primary_key=True)
    scenario_id = Column(String(50), nullable=False, index=True)
    incident_id = Column(String(50), nullable=False, index=True)
    task_code = Column(String(20), nullable=False)
    title = Column(String(150), nullable=False)
    instruction = Column(Text, nullable=False)
    location_name = Column(String(150), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    priority = Column(String(20), default="HIGH")
    assigned_unit = Column(String(100), default="Pune Police Traffic & Law Enforcement")
    status = Column(String(30), default="CREATED", index=True)  # CREATED, ASSIGNED, ACKNOWLEDGED, IN_PROGRESS, COMPLETED
    provenance = Column(String(50), default="SIMULATED", nullable=False)
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class RescueMissionModel(Base):
    __tablename__ = "rescue_missions"

    id = Column(String(50), primary_key=True)
    scenario_id = Column(String(50), nullable=False, index=True)
    incident_id = Column(String(50), nullable=False, index=True)
    mission_code = Column(String(20), nullable=False)
    title = Column(String(150), nullable=False)
    location_name = Column(String(150), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    geom = Column(Geometry(geometry_type="POINT", srid=4326), nullable=True)
    priority = Column(String(20), default="CRITICAL")
    affected_count = Column(Integer, default=12)
    trapped_count = Column(Integer, default=5)
    assigned_team = Column(String(100), default="SDRF Unit 1 / NDRF 5th Battalion")
    status = Column(String(30), default="CREATED", index=True)  # CREATED, ASSIGNED, RESPONDING, ARRIVED, RESCUE_COMPLETE
    access_condition = Column(String(50), default="Partially Blocked")
    recommended_route_name = Column(String(100), default="Karve Road Clearance Corridor")
    alternate_route_name = Column(String(100), default="Paud Road Outer Detour")
    nearest_shelter = Column(String(150), default="Kothrud Community Sports Complex")
    eta_minutes = Column(Integer, default=8)
    route_waypoints = Column(JSONB, default=list)
    provenance = Column(String(50), default="SIMULATED", nullable=False)
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())


class ProtocolEventModel(Base):
    __tablename__ = "protocol_events"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    event_id = Column(String(50), nullable=False, unique=True, index=True)
    scenario_id = Column(String(50), nullable=False, index=True)
    incident_id = Column(String(50), nullable=False, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    actor_role = Column(String(50), nullable=False)
    actor_id = Column(String(100), nullable=False)
    location_name = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    payload = Column(JSONB, default=dict)
    provenance = Column(String(50), default="SIMULATED", nullable=False)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True)
