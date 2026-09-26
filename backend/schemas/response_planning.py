"""
SIH26001 - Response Planning & Safe Route Simulation Schemas
Strict typing for multi-hazard routing, team dispatch, crowd avoidance, and what-if simulation.
"""

from enum import Enum
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field


class DisasterType(str, Enum):
    FLOOD = "FLOOD"
    LANDSLIDE = "LANDSLIDE"
    EARTHQUAKE = "EARTHQUAKE"
    FIRE = "FIRE"
    INDUSTRIAL_CHEMICAL = "INDUSTRIAL_CHEMICAL"
    HEATWAVE = "HEATWAVE"
    STORM = "STORM"
    DAM_RESERVOIR = "DAM_RESERVOIR"
    CROWD_EMERGENCY = "CROWD_EMERGENCY"
    CUSTOM = "CUSTOM"


class SimulationMode(str, Enum):
    EVACUATION = "EVACUATION"
    RESPONSE_TEAM = "RESPONSE_TEAM"
    RESOURCE_TRANSFER = "RESOURCE_TRANSFER"
    MEDICAL_EVACUATION = "MEDICAL_EVACUATION"


class RouteClassification(str, Enum):
    PRIMARY_SAFE = "PRIMARY_SAFE"      # Displayed as "LOWER-RISK ROUTE"
    ALTERNATE = "ALTERNATE"            # Displayed as "ALTERNATE ROUTE"
    FASTEST = "FASTEST"                # Displayed as "FASTEST (ELEVATED RISK)"


class RouteRiskLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class CrowdExposureLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class TeamStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    DISPATCHED = "DISPATCHED"
    EN_ROUTE = "EN_ROUTE"
    ON_SCENE = "ON_SCENE"
    BUSY = "BUSY"
    STANDBY = "STANDBY"


class CandidateRoute(BaseModel):
    id: str
    name: str
    classification: RouteClassification
    label: str  # e.g. "RECOMMENDED LOWER-RISK ROUTE"
    distance_km: float
    eta_minutes: int
    risk_score: int  # 0-100
    risk_level: RouteRiskLevel
    crowd_exposure: CrowdExposureLevel
    hazard_exposure_summary: str
    blocked_segments: List[str] = Field(default_factory=list)
    is_blocked: bool = False
    waypoints: List[List[float]] = Field(default_factory=list)  # [[lat, lng], ...]
    turn_by_turn: List[str] = Field(default_factory=list)
    route_color: str
    dash_pattern: Optional[str] = None


class DispatchedTeam(BaseModel):
    team_id: str
    team_name: str
    agency: str  # NDRF, SDRF, Fire, Police, EMS
    role: str    # "PRIMARY_RESPONSE", "SECONDARY_STANDBY", "MEDICAL_SUPPORT", "TRAFFIC_CROWD_CONTROL"
    base_name: str
    base_coords: List[float]
    assigned_incident_id: Optional[str] = None
    personnel_count: int
    equipment: List[str]
    status: TeamStatus
    eta_minutes: int
    distance_km: float
    route_coords: List[List[float]] = Field(default_factory=list)
    why_this_team: Dict[str, Any]  # capability_match, distance_km, eta, equipment_suitability


class CrowdHotspot(BaseModel):
    id: str
    name: str
    coords: List[float]
    radius_meters: int
    density_level: CrowdExposureLevel
    density_penalty: int
    estimated_people: int
    bottleneck_warning: bool
    recommended_action: str


class CrowdObservation(BaseModel):
    id: str
    latitude: float
    longitude: float
    timestamp: str
    estimated_people: int
    area_sq_m: float
    density_per_sq_m: float
    source: str
    confidence: str
    provenance: str = "SIMULATED"


class CrowdZone(BaseModel):
    zone_id: str
    name: str
    taluka: str
    polygon: List[List[float]]  # GeoJSON polygon [[lat, lng], [lat, lng], ...]
    center: List[float]         # [lat, lng]
    estimated_people: int
    area_sq_m: float
    density_per_sq_m: float
    density_level: CrowdExposureLevel
    trend: str                  # "INCREASING" | "STABLE" | "DECREASING"
    timestamp: str
    source: str
    confidence: str
    provenance: str = "SIMULATED"
    is_bottleneck: bool = False
    bottleneck_reason: Optional[str] = None
    recommended_action: str
    associated_roads: List[str] = Field(default_factory=list)
    associated_incidents: List[str] = Field(default_factory=list)
    elevation_m: float = 650.0  # Elevation in meters for 3D terrain and extrusion
    time_slices: Dict[str, Dict[str, Any]] = Field(default_factory=dict)


class TimelineEvent(BaseModel):
    time_offset: str  # "T+0", "T+2 min", "T+4 min", etc.
    title: str
    description: str
    actor: str
    status: str  # "COMPLETED", "ACTIVE", "SCHEDULED"


class ResponsePlan(BaseModel):
    scenario_title: str
    disaster_type: str
    primary_action: str
    secondary_standby: str
    medical_directive: str
    traffic_directive: str
    evacuation_corridor: str
    monitoring_directive: str


class SimulationRequest(BaseModel):
    disaster_type: DisasterType = DisasterType.LANDSLIDE
    district_id: str = "pune"
    incident_id: Optional[str] = None
    start_location_name: str = "Bhor Taluka Sub-District Hospital"
    start_coords: List[float] = Field(default_factory=lambda: [18.1472, 73.8441])
    destination_name: str = "Bhor Government Polytechnic Relief Shelter"
    destination_coords: List[float] = Field(default_factory=lambda: [18.1520, 73.8420])
    mode: SimulationMode = SimulationMode.EVACUATION
    blocked_route_ids: List[str] = Field(default_factory=list)
    crowd_surge_pct: float = 0.0
    rainfall_surge_pct: float = 0.0
    sdrf_unavailable: bool = False
    custom_weights: Optional[Dict[str, float]] = None


class WhatIfComparison(BaseModel):
    baseline_active_route_id: str
    baseline_eta: int
    baseline_distance: float
    baseline_risk: int
    scenario_active_route_id: str
    scenario_eta: int
    scenario_distance: float
    scenario_risk: int
    delta_eta: int
    delta_distance: float
    delta_risk: int
    summary: str


class SimulationResult(BaseModel):
    simulation_id: str
    timestamp: str
    disaster_type: str
    district_id: str
    mode: str
    start_location: Dict[str, Any]
    destination: Dict[str, Any]
    candidate_routes: List[CandidateRoute]
    active_route_id: str
    dispatched_teams: List[DispatchedTeam]
    crowd_hotspots: List[CrowdHotspot]
    crowd_zones: List[CrowdZone] = Field(default_factory=list)
    timeline: List[TimelineEvent]
    response_plan: ResponsePlan
    ai_explanation: str
    provenance: Dict[str, str]
    disclaimer: str = "Simulation — decision support only. Routes reflect modeled constraints and must be verified by field incident commanders."
    what_if_comparison: Optional[WhatIfComparison] = None
