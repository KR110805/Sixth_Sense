export interface HealthResponse {
  status: string;
  service: string;
}

export interface ComponentStatus {
  status: "ok" | "not_initialized" | "degraded" | "unavailable";
  message?: string;
  details?: Record<string, any>;
}

export interface SystemStatusResponse {
  api: ComponentStatus;
  database: ComponentStatus;
  sensor_pipeline: ComponentStatus;
  risk_engine: ComponentStatus;
  timestamp: string;
  environment: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? "" : "http://localhost:8000");

export async function fetchHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function fetchSystemStatus(): Promise<SystemStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/system/status`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Phase 3: Historical Replay & Alarm Types
// ---------------------------------------------------------------------------

export interface DataProvenance {
  source_type: string;
  source_name: string;
  authentic_base: boolean;
  synthetic_telemetry: boolean;
  simulation: boolean;
  citation: string;
  notes: string;
}

export interface AuthenticContext {
  historical_event_date: string;
  reporting_agency: string;
  recorded_rainfall_mm_24h?: number;
  recorded_cumulative_rain_mm?: number;
  official_damage_summary: string;
  verified_timeline_anchor: string;
}

export interface ReconstructedTelemetry {
  rainfall_1h_mm: number;
  rainfall_accum_48h_mm: number;
  soil_moisture_pct: number;
  pore_pressure_kpa: number;
  ground_movement_mm: number;
  tilt_deg: number;
  vibration_g: number;
  insar_velocity_mm_yr: number;
  slope_angle_deg: number;
}

export interface ContributingFactor {
  factor_name: string;
  score_contribution: number;
  weight_pct: number;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  description: string;
}

export interface RiskAssessment {
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  trend: "STABLE" | "SLOW_INCREASE" | "RAPID_INCREASE" | "CRITICAL_SPIKE";
  contributing_factors: ContributingFactor[];
  confidence_pct: number;
  summary: string;
}

export interface TriggeredAlert {
  alert_id: string;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  risk_score: number;
  message: string;
  timestamp: string;
  affected_infrastructure: string[];
  recommended_response: string;
  mqtt_topic: string;
}

export interface ReplayStep {
  step_index: number;
  time_offset: string;
  relative_hours: number;
  label: string;
  authentic_context: AuthenticContext;
  reconstructed_telemetry: ReconstructedTelemetry;
  risk_assessment: RiskAssessment;
  triggered_alert?: TriggeredAlert | null;
}

export interface HistoricalScenario {
  id: string;
  name: string;
  region: string;
  coordinates: { latitude: number; longitude: number };
  date_range: string;
  event_type: string;
  description: string;
  provenance: DataProvenance;
  steps: ReplayStep[];
  total_steps: number;
}

export interface ScenarioSummary {
  id: string;
  name: string;
  region: string;
  date_range: string;
  event_type: string;
  provenance: DataProvenance;
  total_steps: number;
}

export interface AlertPayload {
  alert_id: string;
  location: string | { name: string; state?: string; district?: string; latitude?: number; longitude?: number };
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  risk_score: number;
  message: string;
  timestamp: string;
  title?: string;
  latitude?: number;
  longitude?: number;
  drivers?: string[];
  data_quality?: "FULL" | "DEGRADED" | "MINIMAL";
  fusion_sources?: Record<string, boolean>;
  acknowledged?: boolean;
  acknowledged_by?: string | null;
  acknowledged_at?: string | null;
  status?: "ACTIVE" | "WATCH" | "RESOLVED" | "ESCALATED";
  escalated_from?: string | null;
  provenance?: Record<string, any> | null;
  source?: string;
  scenario_id?: string | null;
  affected_infrastructure?: string | string[];
  recommended_response?: string;
  recommended_actions?: string[];
}

export interface AlertEvaluationResponse {
  decision: "NO_ALERT" | "WATCH" | "CREATED" | "ALREADY_ACTIVE" | "ESCALATED" | "RESOLVED";
  reason: string;
  severity?: string | null;
  alert?: AlertPayload | null;
}

export interface AlarmStatusResponse {
  virtual_alarm_active: boolean;
  physical_esp32_connected: boolean;
  physical_esp32_last_seen?: string | null;
  current_alarm_state: "IDLE" | "NORMAL" | "WARNING" | "HIGH_ALERT" | "CRITICAL_ALARM";
  is_muted: boolean;
  active_alert?: AlertPayload | TriggeredAlert | null;
  recent_mqtt_topic?: string | null;
}

export async function fetchReplayScenarios(): Promise<ScenarioSummary[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/replay/scenarios`, { cache: "no-store" });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function fetchScenarioDetails(scenarioId: string): Promise<HistoricalScenario | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/replay/scenarios/${scenarioId}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function evaluateReplayStep(scenarioId: string, stepIndex: number): Promise<ReplayStep | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/replay/evaluate?scenario_id=${scenarioId}&step_index=${stepIndex}`, {
      method: "POST",
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchAlarmStatus(): Promise<AlarmStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts/status`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchActiveAlerts(): Promise<AlertPayload[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts/active`, { cache: "no-store" });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function fetchAllAlerts(): Promise<AlertPayload[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts`, { cache: "no-store" });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function evaluateRiskAlert(fusion: FusionResponse): Promise<AlertEvaluationResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fusion),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function acknowledgeAlert(alertId: string, acknowledgedBy = "panel_operator"): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts/${alertId}/ack`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alert_id: alertId, acknowledged_by: acknowledgedBy }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function triggerBackendDemoAlert(
  severity: string = "HIGH",
  location: string = "Shillong"
): Promise<AlertEvaluationResponse | null> {
  const payload = { severity, location };
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/alerts/demo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      // Relative fallback if host/port differs
      const fallbackRes = await fetch("/api/v1/alerts/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!fallbackRes.ok) return null;
      return await fallbackRes.json();
    }
    return await res.json();
  } catch {
    try {
      const fallbackRes = await fetch("/api/v1/alerts/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!fallbackRes.ok) return null;
      return await fallbackRes.json();
    } catch {
      return null;
    }
  }
}

export async function resetBackendDemoAlert(
  location: string = "Shillong"
): Promise<AlertEvaluationResponse | null> {
  return triggerBackendDemoAlert("NORMAL", location);
}


// ---------------------------------------------------------------------------
// Phase 4.1: Environmental Data Foundation Types & APIs
// ---------------------------------------------------------------------------

export interface EnvironmentalProvenanceDetails {
  source: string;
  product: string;
  version: string;
  status: "AUTHENTIC" | "RECONSTRUCTED" | "SIMULATED" | "UNAVAILABLE";
  spatial_resolution: string;
  spatial_alignment: string;
  temporal_resolution: string;
  temporal_alignment: string;
  crs: string;
  reason?: string;
  data_age_hours?: number | null;
  missing_data_indicator?: boolean;
  vertical_accuracy_m?: number;
}

export interface EnvironmentalFeatureRecord {
  id?: number;
  timestamp: string;
  location_name: string;
  latitude: number;
  longitude: number;
  rainfall_mm_hr: number | null;
  rainfall_3h_mm: number | null;
  rainfall_6h_mm: number | null;
  rainfall_24h_mm: number | null;
  rainfall_72h_mm: number | null;
  soil_wetness_index: number | null;
  soil_status: string;
  elevation_m: number | null;
  slope_deg: number | null;
  aspect_deg: number | null;
  curvature: number | null;
  provenance: {
    rainfall?: EnvironmentalProvenanceDetails;
    soil_wetness?: EnvironmentalProvenanceDetails;
    terrain?: EnvironmentalProvenanceDetails;
    alignment_timestamp?: string;
  };
  created_at?: string;
}

export interface LatestFeaturesSummaryResponse {
  generated_at: string;
  locations: EnvironmentalFeatureRecord[];
}

export interface LocationProfileResponse {
  location_name: string;
  site_name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  latest_feature: EnvironmentalFeatureRecord | null;
  dem_tile: string;
  swi_coverage_status: string;
  swi_official_extent: string;
  reason: string;
}

export async function fetchLatestEnvironmentalFeatures(): Promise<LatestFeaturesSummaryResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/environment/latest`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchLocationEnvironmentalProfile(location: string): Promise<LocationProfileResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/environment/${location.toLowerCase()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Phase 4.2: Risk Intelligence Foundation Types & APIs
// ---------------------------------------------------------------------------

export interface ContributingFactorItem {
  name: string;
  score_contribution: number;
  weight_pct: number;
  severity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  description: string;
}

export interface RiskDataQuality {
  completeness_pct: number;
  missing_features: string[];
  overall_status: "HIGH" | "MEDIUM" | "LOW" | "INSUFFICIENT_DATA";
  confidence_notes: string;
}

export interface RiskAssessmentRecord {
  location: string;
  timestamp: string;
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  trend: "STABLE" | "SLOW_INCREASE" | "RAPID_INCREASE" | "CRITICAL_SPIKE";
  top_contributing_factors: ContributingFactorItem[];
  data_quality: RiskDataQuality;
  provenance: Record<string, any>;
  model_version: string;
  explanation: string;
  fused_features?: any;
}

export interface LatestRiskSummaryResponse {
  generated_at: string;
  locations: RiskAssessmentRecord[];
}

export interface RiskExplanationRecord {
  location: string;
  timestamp: string;
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  trend: string;
  summary: string;
  driver_narratives: string[];
  missing_data_narrative: string;
  operational_recommendation: string;
  model_version: string;
  disclaimer: string;
}

export interface WhatIfScenarioRequest {
  location: string;
  rainfall_multiplier: number;
  ground_movement_multiplier: number;
  slope_delta_deg: number;
}

export interface WhatIfScenarioResponse {
  location: string;
  baseline_score: number;
  baseline_level: string;
  scenario_score: number;
  scenario_level: string;
  delta_score: number;
  changed_factors: string[];
  is_scenario: boolean;
  label: string;
  scenario_explanation: string;
}

export async function fetchLatestRiskSummary(): Promise<LatestRiskSummaryResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/risk/latest`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchLocationRisk(location: string): Promise<RiskAssessmentRecord | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/risk/${location.toLowerCase()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchLocationRiskExplanation(location: string): Promise<RiskExplanationRecord | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/risk/${location.toLowerCase()}/explanation`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function simulateWhatIfScenario(payload: WhatIfScenarioRequest): Promise<WhatIfScenarioResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/risk/what-if`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Phase 5.1: Multi-Source Risk Fusion Types & APIs
// ---------------------------------------------------------------------------

export interface FusionSusceptibilityInput {
  susceptibility_score: number;
  model_version?: string;
}

export interface FusionRSFInput {
  warning_score: number;
  model_probability: number;
  risk_level?: string;
  provenance?: string;
}

export interface FusionEnvironmentalInput {
  rainfall_1h_mm?: number | null;
  rainfall_24h_mm?: number | null;
  soil_moisture_pct?: number | null;
  pore_pressure_kpa?: number | null;
  ground_movement_mm?: number | null;
  tilt_deg?: number | null;
  vibration_g?: number | null;
}

export interface FusionInput {
  location: string;
  timestamp?: string;
  susceptibility?: FusionSusceptibilityInput;
  rsf_early_warning?: FusionRSFInput;
  environmental?: FusionEnvironmentalInput;
}

export interface EvidenceContribution {
  source: string;
  raw_score: number;
  weight: number;
  active_weight: number;
  weighted_contribution: number;
  available: boolean;
  provenance?: string | null;
}

export interface ConflictFlag {
  pair: string;
  severity: "MINOR" | "MODERATE" | "MAJOR";
  description: string;
}

export interface FusionDataQuality {
  sources_present: number;
  sources_total: number;
  evidence_completeness: number;
  missing_sources: string[];
  environmental_fields_present: number;
  environmental_fields_total: number;
  quality_tier: "FULL" | "DEGRADED" | "MINIMAL";
}

export interface FusionResponse {
  location: string;
  timestamp: string;
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  evidence_contributions: EvidenceContribution[];
  conflicts: ConflictFlag[];
  data_quality: FusionDataQuality;
  explanation: string;
  operational_recommendation: string;
  model_version: string;
  governance_note: string;
}

export async function fetchRiskFusion(input: FusionInput): Promise<FusionResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/risk/fusion`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

