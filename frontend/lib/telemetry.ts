export interface SensorTelemetry {
  sensor_id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  rainfall_mm_hr?: number | null;
  soil_moisture_pct?: number | null;
  pore_pressure_kpa?: number | null;
  ground_movement_mm?: number | null;
  vibration_g?: number | null;
  tilt_deg?: number | null;
  temperature_c?: number | null;
  humidity_pct?: number | null;
  scenario: string;
  source: string;
}

export interface TelemetryReadingOut extends SensorTelemetry {
  id: number;
  quality_flag: string;
  created_at: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? "" : "http://localhost:8000");

export async function fetchLatestTelemetry(): Promise<TelemetryReadingOut[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/telemetry/latest`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.error("Failed to fetch latest telemetry:", err);
    return [];
  }
}

export async function fetchRecentTelemetry(sensorId: string, limit = 50): Promise<TelemetryReadingOut[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/telemetry/recent?sensor_id=${sensorId}&limit=${limit}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.error(`Failed to fetch recent telemetry for ${sensorId}:`, err);
    return [];
  }
}
