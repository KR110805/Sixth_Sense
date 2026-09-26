"""
SIH26001 - Maharashtra Disaster Intelligence & Operations Center
Pydantic Schemas for Maharashtra State Data Contracts.
Strict typed schemas matching Maharashtra SEOC specifications.
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime


class DistrictBase(BaseModel):
    id: str
    division_id: Optional[str] = None
    name: str
    marathi_name: str
    headquarters: str
    latitude: float
    longitude: float
    population_approx: Optional[str] = None
    area_sq_km: Optional[float] = None
    primary_hazards: List[str] = Field(default_factory=list)
    is_pilot_monitored: bool = False
    hazard_vulnerability: str = "MODERATE"
    default_risk_level: str = "NORMAL"
    default_risk_score: int = 20
    road_access: str = "NORMAL"
    resource_pressure: str = "NORMAL"
    weather_summary: Optional[str] = None
    major_corridor: Optional[str] = None
    assigned_sdrf_force: Optional[str] = None


class DistrictOut(DistrictBase):
    model_config = ConfigDict(from_attributes=True)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class DivisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    headquarters: str
    districts: List[DistrictOut] = Field(default_factory=list)


class IncidentCreate(BaseModel):
    district_id: str
    title: str
    hazard_type: str
    severity: str = "MODERATE"
    stage: str = "REPORTED"
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    reporter_type: str = "OFFICIAL"
    description: Optional[str] = None
    affected_population: int = 0
    casualties_count: int = 0
    dispatched_teams: List[Dict[str, Any]] = Field(default_factory=list)


class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    hazard_type: Optional[str] = None
    severity: Optional[str] = None
    stage: Optional[str] = None  # REPORTED, VERIFYING, CONFIRMED, RESPONDING, RESOLVED
    description: Optional[str] = None
    affected_population: Optional[int] = None
    casualties_count: Optional[int] = None
    dispatched_teams: Optional[List[Dict[str, Any]]] = None


class IncidentVerifyRequest(BaseModel):
    verification_status: str = Field(..., description="Target verification status: VERIFIED or DISMISSED")
    verified_by: Optional[str] = None
    officer_name: Optional[str] = None
    notes: Optional[str] = None


class IncidentEscalateRequest(BaseModel):
    reason: str = Field(..., description="Reason for escalating incident to State Command Center")
    escalated_by: Optional[str] = None
    officer_name: Optional[str] = None


class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    district_id: str
    title: str
    hazard_type: str
    severity: str
    stage: str
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    reporter_type: str = "CITIZEN"
    description: Optional[str] = None
    affected_population: int = 0
    casualties_count: int = 0
    dispatched_teams: List[Dict[str, Any]] = Field(default_factory=list)
    verification_status: str = "UNVERIFIED"
    escalated_to_state: bool = False
    escalation_reason: Optional[str] = None
    taluka: Optional[str] = None
    reported_at: datetime
    updated_at: Optional[datetime] = None


class TalukaOut(BaseModel):
    id: str
    district_id: str
    name: str
    marathi_name: str
    headquarters: str
    latitude: float
    longitude: float
    population_approx: str
    area_sq_km: float
    primary_hazards: List[str] = Field(default_factory=list)
    risk_level: str
    risk_score: int
    active_incidents: int
    river_basin: Optional[str] = None
    key_dams: List[str] = Field(default_factory=list)


class DistrictOverviewOut(BaseModel):
    district_id: str
    name: str
    marathi_name: str
    headquarters: str
    division: str
    coordinates: List[float]
    population: str
    area_sq_km: float
    risk_score: int
    risk_level: str
    trend: str
    talukas_count: int
    active_incidents_count: int
    unverified_incidents_count: int
    active_alerts_count: int
    active_restrictions_count: int
    weather_summary: Optional[Dict[str, Any]] = None
    talukas: List[TalukaOut] = Field(default_factory=list)



class FieldReportCreate(BaseModel):
    incident_id: str
    district_id: str
    officer_name: str
    agency: str
    notes: str
    status: str = "SUBMITTED"
    media_urls: List[str] = Field(default_factory=list)


class FieldReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_id: str
    district_id: str
    officer_name: str
    agency: str
    notes: str
    status: str
    media_urls: List[str] = Field(default_factory=list)
    reported_at: datetime


class DataSourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    agency: str
    category: str
    protocol: str = "REST"
    frequency_seconds: int = 900
    endpoint: Optional[str] = None
    auth_type: str = "API_KEY"
    status: str  # AUTHENTIC, UNAVAILABLE, DEGRADED
    latency_ms: Optional[int] = None
    last_sync_at: Optional[datetime] = None
    failure_reason: Optional[str] = None


class WeatherObservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Optional[int] = None
    district_id: str
    station_id: Optional[str] = None
    rainfall_1h_mm: Optional[float] = None
    rainfall_24h_mm: Optional[float] = None
    temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None
    wind_speed_kmh: Optional[float] = None
    warning_color: str = "GREEN_NORMAL"
    source: str = "IMD"
    provenance: str = "AUTHENTIC"
    observed_at: datetime
    retrieved_at: Optional[datetime] = None


class RiverGaugeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    district_id: Optional[str] = None
    station_name: str
    river_name: str
    basin: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    current_level_m: Optional[float] = None
    warning_level_m: Optional[float] = None
    danger_level_m: Optional[float] = None
    status: str = "NORMAL"
    source: str = "CWC"
    provenance: str = "AUTHENTIC"
    observed_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ReservoirOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    district_id: Optional[str] = None
    name: str
    gross_capacity_tmc: Optional[float] = None
    current_storage_tmc: Optional[float] = None
    storage_pct: Optional[float] = None
    inflow_cusecs: Optional[float] = None
    discharge_cusecs: Optional[float] = None
    status: str = "NORMAL"
    source: str = "WRD_MAHARASHTRA"
    provenance: str = "AUTHENTIC"
    updated_at: Optional[datetime] = None


class HydrologySummaryOut(BaseModel):
    timestamp: datetime
    gauges_count: int
    above_danger_count: int
    above_warning_count: int
    average_reservoir_storage_pct: float
    river_gauges: List[RiverGaugeOut] = Field(default_factory=list)
    reservoirs: List[ReservoirOut] = Field(default_factory=list)


class DistrictRiskSummaryOut(BaseModel):
    district_id: str
    district_name: str
    division: str
    risk_score: int
    risk_level: str
    trend: str
    dominant_hazard: str
    weather_score: float
    hydrology_score: float
    vulnerability_score: float
    historical_score: float
    contributing_factors: List[Dict[str, Any]] = Field(default_factory=list)
    evaluated_at: datetime


class StateRiskOverviewOut(BaseModel):
    timestamp: datetime
    state_average_score: float
    critical_districts_count: int
    high_districts_count: int
    warning_districts_count: int
    advisory_districts_count: int
    normal_districts_count: int
    districts: List[DistrictRiskSummaryOut]
