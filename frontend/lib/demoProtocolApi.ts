/**
 * SIXTH SENSE — Pune Multi-Role Mobile & Demo Protocol API Client
 * Provides strictly typed interfaces and helper methods for:
 * 1. Demo Protocol Scenario Control (Start, Pause, Resume, Reset, Presets)
 * 2. Citizen Safety & SOS Endpoints
 * 3. Police Tactical Tasks & Crowd Hotspots
 * 4. Rescue Team Missions & Routing
 * 5. WebSocket stream with automatic fallback polling
 */

export interface DemoMetrics {
  active_sos: number;
  citizens_marked_safe: number;
  police_tasks_total: number;
  police_tasks_completed: number;
  rescue_missions_total: number;
  rescue_missions_completed: number;
}

export interface DemoScenarioConfig {
  disaster_type: string;
  location_name: string;
  district_id?: string;
  latitude: number;
  longitude: number;
  radius_meters?: number;
  severity: string;
  affected_population: number;
  trapped_people: number;
  crowd_density?: string;
  road_conditions?: string;
  weather_summary?: string;
  custom_title?: string;
}

export interface DemoScenarioOut {
  id: string;
  incident_id: string;
  disaster_type: string;
  location_name: string;
  district_id: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  severity: string;
  affected_population: number;
  trapped_people: number;
  crowd_density: string;
  road_conditions: string;
  weather_summary: string;
  status: "IDLE" | "RUNNING" | "PAUSED" | "RESOLVED";
  started_at: string;
  paused_at?: string | null;
  resolved_at?: string | null;
  provenance: string;
  metrics: DemoMetrics;
}

export interface CitizenSosRequest {
  citizen_name?: string;
  contact_number?: string;
  latitude: number;
  longitude: number;
  location_detail?: string;
  people_count?: number;
  medical_emergency?: boolean;
  notes?: string;
}

export interface CitizenStatusUpdate {
  citizen_id: string;
  is_safe: boolean;
  latitude?: number;
  longitude?: number;
  current_location?: string;
}

export interface CitizenSosOut {
  id: string;
  scenario_id: string;
  citizen_name: string;
  contact_number: string;
  latitude: number;
  longitude: number;
  location_detail: string;
  people_count: number;
  medical_emergency: boolean;
  notes: string;
  status: "PENDING" | "ASSIGNED" | "RESCUING" | "RESOLVED";
  assigned_unit?: string | null;
  created_at: string;
  updated_at: string;
  provenance: string;
}

export interface PoliceTaskOut {
  id: string;
  scenario_id: string;
  incident_id: string;
  task_code: string;
  title: string;
  instruction: string;
  location_name: string;
  latitude: number;
  longitude: number;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  assigned_unit: string;
  status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";
  created_at: string;
  updated_at: string;
  notes?: string | null;
  provenance: string;
}

export interface RescueMissionOut {
  id: string;
  scenario_id: string;
  incident_id: string;
  mission_code: string;
  target_location: string;
  latitude: number;
  longitude: number;
  trapped_count: number;
  extricated_count: number;
  assigned_team: string;
  status: "ASSIGNED" | "RESPONDING" | "ARRIVED" | "COMPLETED";
  triage_level: "RED_CRITICAL" | "YELLOW_URGENT" | "GREEN_MINOR";
  hazard_briefing: string;
  created_at: string;
  updated_at: string;
  provenance: string;
}

export interface ProtocolEventOut {
  id: string;
  scenario_id: string;
  event_type: string;
  actor_role: string;
  headline: string;
  detail: string;
  severity: string;
  timestamp: string;
  provenance: string;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  category: string;
  location: string;
  description: string;
  config: DemoScenarioConfig;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? "" : "http://localhost:8000");

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    let errorMsg = `API Error ${res.status}: ${res.statusText}`;
    try {
      const errData = await res.json();
      if (errData.detail) errorMsg = errData.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(errorMsg);
  }

  return res.json();
}

// -------------------------------------------------------------
// DEMO PROTOCOL CONTROLLER API
// -------------------------------------------------------------

export async function getDemoPresets(): Promise<any[]> {
  const data = await fetchJson<any>(`${API_BASE}/api/v1/demo/presets`);
  return Array.isArray(data) ? data : [];
}

export async function getActiveScenario(): Promise<DemoScenarioOut | null> {
  return fetchJson<DemoScenarioOut | null>(`${API_BASE}/api/v1/demo/scenario/active`);
}

export async function startDemoScenario(config: DemoScenarioConfig): Promise<DemoScenarioOut> {
  return fetchJson<DemoScenarioOut>(`${API_BASE}/api/v1/demo/start`, {
    method: "POST",
    body: JSON.stringify(config),
  });
}

export async function pauseDemoScenario(): Promise<{ status: string; message: string }> {
  return fetchJson(`${API_BASE}/api/v1/demo/pause`, { method: "POST" });
}

export async function resumeDemoScenario(): Promise<{ status: string; message: string }> {
  return fetchJson(`${API_BASE}/api/v1/demo/resume`, { method: "POST" });
}

export async function resetDemoScenario(): Promise<{ status: string; message: string }> {
  return fetchJson(`${API_BASE}/api/v1/demo/reset`, { method: "POST" });
}

export async function getDemoEvents(limit: number = 30): Promise<ProtocolEventOut[]> {
  const data = await fetchJson<any>(`${API_BASE}/api/v1/demo/events?limit=${limit}`);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.events)) return data.events;
  return [];
}

// -------------------------------------------------------------
// CITIZEN ROLE API
// -------------------------------------------------------------

export async function markCitizenSafe(payload: CitizenStatusUpdate): Promise<{ status: string; message: string }> {
  return fetchJson(`${API_BASE}/api/v1/mobile/citizen/safe`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitCitizenSos(payload: CitizenSosRequest): Promise<CitizenSosOut> {
  return fetchJson<CitizenSosOut>(`${API_BASE}/api/v1/mobile/citizen/sos`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getCitizenActiveAlert(districtId: string = "pune"): Promise<any> {
  return fetchJson(`${API_BASE}/api/v1/mobile/citizen/active-alert?district_id=${districtId}`);
}

export async function getCitizenShelters(lat: number = 18.5204, lon: number = 73.8567): Promise<any[]> {
  return fetchJson<any[]>(`${API_BASE}/api/v1/mobile/citizen/shelters?lat=${lat}&lon=${lon}`);
}

// -------------------------------------------------------------
// POLICE ROLE API
// -------------------------------------------------------------

export async function getPoliceTasks(): Promise<PoliceTaskOut[]> {
  return fetchJson<PoliceTaskOut[]>(`${API_BASE}/api/v1/mobile/police/tasks`);
}

export async function updatePoliceTask(
  taskId: string,
  status: "ASSIGNED" | "IN_PROGRESS" | "COMPLETED",
  notes?: string
): Promise<PoliceTaskOut> {
  return fetchJson<PoliceTaskOut>(`${API_BASE}/api/v1/mobile/police/tasks/${taskId}/status`, {
    method: "POST",
    body: JSON.stringify({ status, notes }),
  });
}

export async function getPoliceCrowdHotspots(): Promise<any[]> {
  return fetchJson<any[]>(`${API_BASE}/api/v1/mobile/police/crowd-hotspots`);
}

// -------------------------------------------------------------
// RESCUE TEAM ROLE API
// -------------------------------------------------------------

export async function getRescueMissions(): Promise<RescueMissionOut[]> {
  return fetchJson<RescueMissionOut[]>(`${API_BASE}/api/v1/mobile/rescue/missions`);
}

export async function updateRescueMission(
  missionId: string,
  status: "ASSIGNED" | "RESPONDING" | "ARRIVED" | "COMPLETED",
  extricatedCount?: number,
  notes?: string
): Promise<RescueMissionOut> {
  return fetchJson<RescueMissionOut>(`${API_BASE}/api/v1/mobile/rescue/missions/${missionId}/status`, {
    method: "POST",
    body: JSON.stringify({ status, extricated_count: extricatedCount, notes }),
  });
}

export async function getRescueTacticalRoutes(missionId?: string): Promise<any> {
  const q = missionId ? `?mission_id=${missionId}` : "";
  return fetchJson(`${API_BASE}/api/v1/mobile/rescue/tactical-routes${q}`);
}

// -------------------------------------------------------------
// WEBSOCKET HELPER WITH POLLING FALLBACK
// -------------------------------------------------------------

export function createRoleWebSocket(
  role: "citizen" | "police" | "rescue" | "demo",
  onMessage: (data: any) => void,
  onError?: (err: any) => void
): { close: () => void } {
  const wsBase = API_BASE.replace(/^http/, "ws");
  const endpoint = role === "demo" ? `${wsBase}/ws/demo` : `${wsBase}/ws/mobile/${role}`;

  let ws: WebSocket | null = null;
  let pollInterval: NodeJS.Timeout | null = null;
  let isClosed = false;

  try {
    ws = new WebSocket(endpoint);

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onMessage(parsed);
      } catch (err) {
        console.error("WS parse error:", err);
      }
    };

    ws.onerror = (err) => {
      console.warn(`WebSocket [${role}] error, activating polling fallback`, err);
      if (onError) onError(err);
      startPolling();
    };

    ws.onclose = () => {
      if (!isClosed) {
        console.warn(`WebSocket [${role}] closed, activating polling fallback`);
        startPolling();
      }
    };
  } catch (e) {
    console.warn(`Could not connect WebSocket [${role}], falling back to polling:`, e);
    startPolling();
  }

  function startPolling() {
    if (pollInterval || isClosed) return;
    pollInterval = setInterval(async () => {
      try {
        if (role === "demo") {
          const [scenario, events] = await Promise.all([
            getActiveScenario(),
            getDemoEvents(15),
          ]);
          onMessage({ type: "DEMO_SYNC", scenario, events });
        } else if (role === "police") {
          const tasks = await getPoliceTasks();
          onMessage({ type: "POLICE_SYNC", tasks });
        } else if (role === "rescue") {
          const missions = await getRescueMissions();
          onMessage({ type: "RESCUE_SYNC", missions });
        } else if (role === "citizen") {
          const alert = await getCitizenActiveAlert();
          onMessage({ type: "CITIZEN_SYNC", alert });
        }
      } catch (err) {
        // quiet polling error
      }
    }, 4000);
  }

  return {
    close: () => {
      isClosed = true;
      if (ws) {
        try {
          ws.close();
        } catch {}
      }
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    },
  };
}
