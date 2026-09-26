import { AlertPayload } from "./api";
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_INFRASTRUCTURE,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_INCIDENTS,
  MaharashtraDistrict,
  MaharashtraInfrastructure,
  MaharashtraResponseForce,
  MaharashtraIncident,
  MAHARASHTRA_CENTER,
  MAHARASHTRA_BOUNDS,
} from "./maharashtraData";

export {
  MAHARASHTRA_CENTER,
  MAHARASHTRA_BOUNDS,
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_INFRASTRUCTURE,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_INCIDENTS,
};

export interface StateDistrictRecord {
  id: string;
  name: string;
  marathiName: string;
  state: string;
  division: string;
  headquarters: string;
  coordinates: [number, number]; // [lat, lon]
  isPilotMonitored: boolean;
  hazardVulnerability: "HIGH" | "VERY_HIGH" | "MODERATE" | "LOW";
  riskScore: number;
  riskLevel: "NORMAL" | "ADVISORY" | "WARNING" | "HIGH" | "CRITICAL";
  trend: "STABLE" | "SLOW_INCREASE" | "DECREASING" | "ELEVATED";
  majorCorridor: string;
  infrastructureCount: number;
  sheltersCount: number;
  assignedSDRFUnit: string;
  status: "ACTIVE_TELEMETRY" | "AWAITING_INGESTION" | "COVERAGE_UNAVAILABLE" | "OPERATIONAL";
  primaryHazards: string[];
  weatherSummary: string;
  populationApprox: string;
  activeIncidentsCount: number;
  roadAccess: "NORMAL" | "CONSTRAINED" | "PARTIALLY_BLOCKED" | "CRITICAL_DISRUPTION";
  resourcePressure: "NORMAL" | "MODERATE" | "ELEVATED" | "HIGH";
  primaryRiskDriver: string;
  lastUpdated: string;
}

// Convert all 36 Maharashtra Districts to StateDistrictRecord
export const STATE_DISTRICTS: StateDistrictRecord[] = MAHARASHTRA_DISTRICTS.map((d) => ({
  id: d.id,
  name: d.name,
  marathiName: d.marathiName,
  state: "Maharashtra",
  division: d.division,
  headquarters: d.headquarters,
  coordinates: d.coordinates,
  isPilotMonitored: false,
  hazardVulnerability: d.riskLevel === "HIGH" || d.riskLevel === "CRITICAL"
    ? "VERY_HIGH"
    : d.riskLevel === "WARNING"
    ? "HIGH"
    : d.riskLevel === "ADVISORY"
    ? "MODERATE"
    : "LOW",
  riskScore: d.riskScore,
  riskLevel: d.riskLevel,
  trend: d.trend,
  majorCorridor: d.majorCorridor,
  infrastructureCount: d.criticalAssetsCount,
  sheltersCount: d.sheltersCount,
  assignedSDRFUnit: d.assignedSDRFForce,
  status: "OPERATIONAL",
  primaryHazards: d.primaryHazards,
  weatherSummary: d.weatherSummary,
  populationApprox: d.populationApprox,
  activeIncidentsCount: d.activeIncidentsCount,
  roadAccess: d.roadAccess,
  resourcePressure: d.resourcePressure,
  primaryRiskDriver: d.primaryRiskDriver,
  lastUpdated: d.lastUpdated,
}));

export interface CriticalInfrastructureAsset {
  id: string;
  name: string;
  type: "HOSPITAL" | "BRIDGE" | "ROAD" | "SHELTER" | "FIRE_STATION" | "POLICE" | "COMMS_RELAY" | "POWER_WATER" | "DAM";
  district: string;
  state: string;
  coordinates: [number, number];
  status: "OPERATIONAL" | "STANDBY" | "AT_RISK" | "DISRUPTED" | "HIGH_LOAD" | "DISCHARGE_ACTIVE";
  riskExposureLevel: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  roadAccess: "CLEAR" | "RESTRICTED" | "IMPEDED" | "UNVERIFIED";
  capacity?: string;
  nearbyHazards: string;
  alternativeAsset: string;
}

export const CRITICAL_INFRASTRUCTURE_REGISTRY: CriticalInfrastructureAsset[] = MAHARASHTRA_INFRASTRUCTURE.map((item) => ({
  id: item.id,
  name: item.name,
  type: item.category as any,
  district: item.district,
  state: "Maharashtra",
  coordinates: item.coordinates,
  status: item.status as any,
  riskExposureLevel: item.status === "DISCHARGE_ACTIVE" || item.status === "HIGH_LOAD" ? "HIGH" : "LOW",
  roadAccess: "CLEAR",
  capacity: item.capacityInfo,
  nearbyHazards: item.notes,
  alternativeAsset: item.contactEmergency,
}));

export interface EmergencyResourceUnit {
  id: string;
  unitName: string;
  category: "DISASTER_RESPONSE" | "FIRE" | "AMBULANCE" | "POLICE" | "RESCUE_TEAMS" | "MEDICAL";
  district: string;
  state: string;
  headquarters: string;
  status: "READY" | "DEPLOYED" | "STANDBY" | "EN_ROUTE";
  personnelCount: number;
  equipment: string[];
  responseCoverageKm: number;
  assignedIncidentId?: string | null;
  coordinates: [number, number];
}

export const EMERGENCY_RESOURCES_REGISTRY: EmergencyResourceUnit[] = MAHARASHTRA_RESPONSE_FORCES.map((force) => ({
  id: force.id,
  unitName: force.name,
  category: force.forceType === "NDRF" || force.forceType === "SDRF"
    ? "DISASTER_RESPONSE"
    : force.forceType === "COAST_GUARD"
    ? "RESCUE_TEAMS"
    : "POLICE",
  district: force.headquartersDistrict,
  state: "Maharashtra",
  headquarters: force.stationedAt,
  status: force.operationalReadiness === "IMMEDIATE" ? "READY" : "DEPLOYED",
  personnelCount: force.personnelStrength,
  equipment: force.equipmentManifest,
  responseCoverageKm: 120,
  coordinates: force.coordinates,
}));

export const DESIGNATED_SHELTERS = MAHARASHTRA_INFRASTRUCTURE.filter((i) => i.category === "SHELTER").map((s) => ({
  id: s.id,
  name: s.name,
  district: s.district,
  state: "Maharashtra",
  coordinates: s.coordinates,
  capacity: s.capacityInfo,
  accessibility: "ACCESSIBLE",
  nearbyHazards: s.notes,
  alternativeShelter: s.contactEmergency,
}));

export interface OperationalIncident {
  id: string;
  title: string;
  type: string;
  hazardType?: string;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  district: string;
  division?: string;
  state: string;
  locationName: string;
  coordinates: [number, number];
  verificationState: "VERIFIED" | "UNDER_REVIEW" | "CORRELATED" | "ACTIONED";
  firstObserved: string;
  lastUpdate: string;
  affectedArea: string;
  accessibility: "ACCESSIBLE" | "RESTRICTED" | "IMPEDED";
  responseState: "DISPATCHED" | "INVESTIGATING" | "CONTAINED" | "ESCALATED";
  primaryDriver: string;
  assignedResources: string[];
  affectedInfrastructure: string[];
  evidenceSummary: string;
}

export function synthesizeOperationalIncidents(_activeAlerts?: AlertPayload[]): OperationalIncident[] {
  // Returns Maharashtra State Operational Incidents
  return MAHARASHTRA_INCIDENTS.map((inc) => ({
    id: inc.id,
    title: inc.title,
    type: inc.hazardType,
    hazardType: inc.hazardType,
    severity: inc.severity === "NORMAL" ? "LOW" : inc.severity === "ADVISORY" ? "MODERATE" : inc.severity as any,
    district: inc.district,
    division: inc.division,
    state: "Maharashtra",
    locationName: inc.locationName,
    coordinates: inc.coordinates,
    verificationState: inc.verificationStatus === "REPORTED" ? "UNDER_REVIEW" : inc.verificationStatus as any,
    firstObserved: inc.firstObserved,
    lastUpdate: inc.lastUpdate,
    affectedArea: inc.affectedAreaDescription,
    accessibility: inc.roadAccessibility === "NORMAL" ? "ACCESSIBLE" : "RESTRICTED",
    responseState: inc.responseStatus === "TEAMS_DISPATCHED" ? "DISPATCHED" : inc.responseStatus === "MONITORING" ? "INVESTIGATING" : "CONTAINED",
    primaryDriver: inc.summary,
    assignedResources: inc.dispatchedForces,
    affectedInfrastructure: [inc.locationName],
    evidenceSummary: inc.evidenceSignals.join(" • "),
  }));
}
