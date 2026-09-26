"""
SIH26001 - Pune Multi-Role Mobile Disaster Response & Demo Protocol Schemas
Pydantic schemas for:
- Demo Scenario Configuration & State
- Citizen Safety & SOS Pipeline
- Police Public-Safety Tasks & Crowd Management
- Rescue Team Operations & Mission Navigation
- Protocol Event Stream & Timeline
"""

from datetime import datetime, timezone
from enum import Enum
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field, field_validator


class DisasterType(str, Enum):
    EARTHQUAKE = "EARTHQUAKE"
    FLOOD = "FLOOD"
    LANDSLIDE = "LANDSLIDE"
    FLASH_FLOOD = "FLASH_FLOOD"
    CLOUDBURST = "CLOUDBURST"
    FIRE = "FIRE"
    BUILDING_COLLAPSE = "BUILDING_COLLAPSE"
    CYCLONE = "CYCLONE"
    INDUSTRIAL_CHEMICAL = "INDUSTRIAL_CHEMICAL"
    ROAD_ACCIDENT = "ROAD_ACCIDENT"
    CUSTOM = "CUSTOM"


class SeverityLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class CrowdDensityLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class RoadConditionLevel(str, Enum):
    NORMAL = "NORMAL"
    PARTIALLY_BLOCKED = "PARTIALLY_BLOCKED"
    BLOCKED = "BLOCKED"
    MULTIPLE_BLOCKAGES = "MULTIPLE_BLOCKAGES"


class ScenarioStatus(str, Enum):
    IDLE = "IDLE"
    RUNNING = "RUNNING"
    PAUSED = "PAUSED"
    RESOLVED = "RESOLVED"
    RESET = "RESET"


class TaskStatus(str, Enum):
    CREATED = "CREATED"
    ASSIGNED = "ASSIGNED"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


class MissionStatus(str, Enum):
    CREATED = "CREATED"
    ASSIGNED = "ASSIGNED"
    RESPONDING = "RESPONDING"
    ARRIVED = "ARRIVED"
    RESCUE_COMPLETE = "RESCUE_COMPLETE"


class SosStatus(str, Enum):
    REPORTED = "REPORTED"
    VERIFYING = "VERIFYING"
    CONFIRMED = "CONFIRMED"
    ASSIGNED = "ASSIGNED"
    RESPONDING = "RESPONDING"
    RESOLVED = "RESOLVED"


# -------------------------------------------------------------
# Configuration & Control Schemas
# -------------------------------------------------------------

class DemoScenarioConfig(BaseModel):
    disaster_type: DisasterType = Field(DisasterType.EARTHQUAKE, description="Primary hazard type")
    location_name: str = Field("Kothrud", description="Area name in Pune (e.g. Kothrud, Sinhagad Road)")
    district_id: str = Field("pune", description="Target district")
    latitude: float = Field(18.5074, description="Centroid latitude")
    longitude: float = Field(73.8077, description="Centroid longitude")
    radius_meters: float = Field(2500.0, description="Affected radius in meters")
    severity: SeverityLevel = Field(SeverityLevel.CRITICAL, description="Hazard severity level")
    affected_population: int = Field(1000, description="Estimated affected population count")
    trapped_people: int = Field(25, description="Estimated trapped victim count")
    crowd_density: CrowdDensityLevel = Field(CrowdDensityLevel.HIGH, description="Observed crowd density tier")
    road_conditions: RoadConditionLevel = Field(RoadConditionLevel.PARTIALLY_BLOCKED, description="Road access restriction")
    weather_summary: Optional[str] = Field("SIMULATED: Dry, seismic aftershock watch active", description="Simulated weather conditions")
    custom_title: Optional[str] = Field(None, description="Custom scenario title")

    @field_validator("disaster_type", mode="before")
    @classmethod
    def normalize_disaster_type(cls, v):
        if isinstance(v, str):
            clean = v.strip().upper().replace(" ", "_")
            return clean
        return v

    @field_validator("severity", mode="before")
    @classmethod
    def normalize_severity(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("crowd_density", mode="before")
    @classmethod
    def normalize_crowd_density(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v

    @field_validator("road_conditions", mode="before")
    @classmethod
    def normalize_road_conditions(cls, v):
        if isinstance(v, str):
            return v.strip().upper()
        return v


class DemoScenarioOut(BaseModel):
    id: str
    incident_id: str
    disaster_type: DisasterType
    location_name: str
    district_id: str
    latitude: float
    longitude: float
    radius_meters: float
    severity: SeverityLevel
    affected_population: int
    trapped_people: int
    crowd_density: CrowdDensityLevel
    road_conditions: RoadConditionLevel
    weather_summary: str
    status: ScenarioStatus
    started_at: Optional[datetime] = None
    paused_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    provenance: str = "SIMULATED"
    metrics: Dict[str, Any] = Field(default_factory=dict)


# -------------------------------------------------------------
# Citizen Schemas
# -------------------------------------------------------------

class CitizenSafeRequest(BaseModel):
    citizen_id: str = Field("DEMO-CITIZEN-01", description="Identifier of the reporting citizen")
    location_name: Optional[str] = Field("Kothrud, Pune", description="Current civilian neighborhood")
    latitude: Optional[float] = Field(18.5080, description="Optional GPS latitude")
    longitude: Optional[float] = Field(73.8090, description="Optional GPS longitude")


class CitizenSosRequest(BaseModel):
    citizen_id: str = Field("DEMO-CITIZEN-01", description="Identifier of the reporting citizen")
    citizen_name: Optional[str] = Field("Citizen Report", description="Display name")
    latitude: float = Field(18.5074, description="Exact GPS latitude requiring rescue")
    longitude: float = Field(73.8077, description="Exact GPS longitude requiring rescue")
    location_name: str = Field("Near Karve Road, Kothrud", description="Descriptive location")
    trapped_count: int = Field(1, description="Number of trapped individuals")
    details: Optional[str] = Field("Building structural crack, stairway blocked", description="Emergency details")


class CitizenSosOut(BaseModel):
    id: str
    scenario_id: str
    incident_id: str
    citizen_id: str
    citizen_name: str
    latitude: float
    longitude: float
    location_name: str
    severity: str
    status: SosStatus
    trapped_count: int
    details: str
    reported_at: datetime
    updated_at: datetime
    provenance: str = "SIMULATED"


class SafeLocationItem(BaseModel):
    id: str
    name: str
    type: str  # SHELTER, HOSPITAL, ASSEMBLY_POINT
    latitude: float
    longitude: float
    distance_km: float
    capacity: int
    current_occupancy: int
    status: str  # OPEN, FULL


class CitizenDashboardStatus(BaseModel):
    has_active_emergency: bool
    scenario: Optional[DemoScenarioOut] = None
    user_status: str  # NORMAL, SAFE, SOS_ACTIVE
    active_sos: Optional[CitizenSosOut] = None
    safety_instructions: List[str] = Field(default_factory=list)
    nearest_safe_location: Optional[SafeLocationItem] = None
    emergency_contacts: List[Dict[str, str]] = Field(default_factory=list)
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# -------------------------------------------------------------
# Police Schemas
# -------------------------------------------------------------

class PoliceTaskOut(BaseModel):
    id: str
    scenario_id: str
    incident_id: str
    task_code: str
    title: str
    instruction: str
    location_name: str
    latitude: float
    longitude: float
    priority: str
    assigned_unit: str
    status: TaskStatus
    created_at: datetime
    updated_at: datetime
    provenance: str = "SIMULATED"


class PoliceOverviewOut(BaseModel):
    has_active_emergency: bool
    scenario: Optional[DemoScenarioOut] = None
    crowd_hotspots: List[Dict[str, Any]] = Field(default_factory=list)
    blocked_roads: List[Dict[str, Any]] = Field(default_factory=list)
    evacuation_corridors: List[Dict[str, Any]] = Field(default_factory=list)
    active_tasks: List[PoliceTaskOut] = Field(default_factory=list)
    priority_zones: List[str] = Field(default_factory=list)
    police_instructions: List[str] = Field(default_factory=list)
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# -------------------------------------------------------------
# Rescue Team Schemas
# -------------------------------------------------------------

class RescueMissionOut(BaseModel):
    id: str
    scenario_id: str
    incident_id: str
    mission_code: str
    title: str
    location_name: str
    latitude: float
    longitude: float
    priority: str
    affected_count: int
    trapped_count: int
    assigned_team: str
    status: MissionStatus
    access_condition: str
    recommended_route_name: str
    alternate_route_name: str
    nearest_shelter: str
    eta_minutes: int
    route_waypoints: List[List[float]] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
    provenance: str = "SIMULATED"


class RescueOverviewOut(BaseModel):
    has_active_emergency: bool
    scenario: Optional[DemoScenarioOut] = None
    active_missions: List[RescueMissionOut] = Field(default_factory=list)
    sos_requests: List[CitizenSosOut] = Field(default_factory=list)
    total_victims_requiring_aid: int = 0
    total_sos_active: int = 0
    assigned_teams: List[str] = Field(default_factory=list)
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# -------------------------------------------------------------
# Protocol Event & Timeline Schemas
# -------------------------------------------------------------

class ProtocolEventOut(BaseModel):
    id: str
    scenario_id: str
    incident_id: str
    event_type: str
    actor_role: str
    actor_id: str
    location_name: str
    message: str
    timestamp: datetime
    payload: Dict[str, Any] = Field(default_factory=dict)
    provenance: str = "SIMULATED"


class TimelineOut(BaseModel):
    scenario_id: str
    status: ScenarioStatus
    event_count: int
    events: List[ProtocolEventOut] = Field(default_factory=list)
