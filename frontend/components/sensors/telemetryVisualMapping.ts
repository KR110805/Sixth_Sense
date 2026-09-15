/**
 * SIH26001 - Phase 5.3: Deterministic Telemetry to Visual State Mapping
 *
 * Translates real telemetry readings into normalized, deterministic visual parameters
 * for the Three.js 3D Sensor Intelligence Field.
 *
 * Rules:
 * 1. Zero Math.random calls in telemetry mapping.
 * 2. Missing sensor fields remain null/undefined — NEVER converted to 0.0 or fake defaults.
 * 3. Physical parameters (rainfall, movement, vibration, tilt) map monotonically to visual attributes.
 * 4. Risk level is an operational monitoring context, not a physical sensor reading.
 */

import { TelemetryReadingOut } from "../../lib/telemetry";
import { PilotLocationConfig } from "../dashboard/DashboardContext";

export interface SensorVisualState {
  sensorId: string;
  name: string;
  locationKey: string;
  latitude: number;
  longitude: number;
  elevationM: number;

  // Operational status
  status: "LIVE" | "STALE" | "ANOMALY" | "OFFLINE";
  isStale: boolean;
  isAnomaly: boolean;
  timestamp: string | null;

  // Rainfall mapping
  rainfallMmHr: number | null;
  rainfallIntensity: number; // 0.0 - 1.0
  rainfallParticleCount: number; // 0 - 1200

  // Ground movement mapping
  groundMovementMm: number | null;
  movementIntensity: number; // 0.0 - 1.0
  movementVectorLength: number; // 0.2 - 3.0

  // Vibration mapping
  vibrationG: number | null;
  vibrationIntensity: number; // 0.0 - 1.0
  vibrationRippleAmplitude: number; // 0.05 - 1.5
  vibrationRippleSpeed: number; // 0.5 - 3.0

  // Inclinometer tilt mapping (physical mast angular deflection)
  tiltDeg: number | null;
  mastTiltRad: number; // Clamped [-0.523, 0.523] rad

  // Unaltered environmental telemetry (null if unavailable, NEVER 0)
  soilMoisturePct: number | null;
  porePressureKpa: number | null;
  temperatureC: number | null;
  humidityPct: number | null;

  // Contextual metadata
  riskLevel: string | null;
  provenance: {
    scenario?: string;
    source?: string;
    qualityFlag?: string;
  };
}

export function calculateRainfallVisuals(rainfallMmHr?: number | null): {
  intensity: number;
  particleCount: number;
} {
  if (rainfallMmHr == null || rainfallMmHr <= 0) {
    return { intensity: 0, particleCount: 0 };
  }

  const intensity = Math.min(1.0, Math.max(0.0, rainfallMmHr / 50.0));
  let particleCount = 0;

  if (rainfallMmHr <= 10.0) {
    particleCount = Math.floor(rainfallMmHr * 12);
  } else if (rainfallMmHr <= 30.0) {
    particleCount = Math.floor(120 + (rainfallMmHr - 10.0) * 18);
  } else if (rainfallMmHr <= 50.0) {
    particleCount = Math.floor(480 + (rainfallMmHr - 30.0) * 36);
  } else {
    particleCount = 1200;
  }

  return { intensity, particleCount };
}

export function calculateMovementVisuals(groundMovementMm?: number | null): {
  intensity: number;
  vectorLength: number;
} {
  if (groundMovementMm == null || groundMovementMm <= 0) {
    return { intensity: 0, vectorLength: 0.2 };
  }

  const intensity = Math.min(1.0, Math.max(0.0, groundMovementMm / 25.0));
  const vectorLength = 0.2 + intensity * 2.8;
  return { intensity, vectorLength };
}

export function calculateVibrationVisuals(vibrationG?: number | null): {
  intensity: number;
  rippleAmplitude: number;
  rippleSpeed: number;
} {
  if (vibrationG == null || vibrationG <= 0) {
    return { intensity: 0, rippleAmplitude: 0.05, rippleSpeed: 0.5 };
  }

  const intensity = Math.min(1.0, Math.max(0.0, vibrationG / 0.15));
  const rippleAmplitude = 0.05 + intensity * 1.45;
  const rippleSpeed = 0.5 + intensity * 2.5;
  return { intensity, rippleAmplitude, rippleSpeed };
}

export function calculateTiltVisuals(tiltDeg?: number | null): number {
  if (tiltDeg == null) {
    return 0;
  }

  const clamped = Math.min(30.0, Math.max(-30.0, tiltDeg));
  return clamped * (Math.PI / 180.0);
}

export function telemetryToVisualState(
  telemetry?: TelemetryReadingOut | null,
  locationConfig?: PilotLocationConfig,
  isStale = false,
  riskLevel?: string | null
): SensorVisualState {
  const sensorId = locationConfig?.sensor_id || telemetry?.sensor_id || "NODE-00";
  const name = locationConfig?.name || "Station";
  const locationKey = locationConfig?.key || "unknown";
  const lat = telemetry?.latitude ?? locationConfig?.latitude ?? 0;
  const lon = telemetry?.longitude ?? locationConfig?.longitude ?? 0;
  const elev = locationConfig?.elevation_m ?? 0;

  if (!telemetry) {
    return {
      sensorId,
      name,
      locationKey,
      latitude: lat,
      longitude: lon,
      elevationM: elev,
      status: "OFFLINE",
      isStale: true,
      isAnomaly: false,
      timestamp: null,
      rainfallMmHr: null,
      rainfallIntensity: 0,
      rainfallParticleCount: 0,
      groundMovementMm: null,
      movementIntensity: 0,
      movementVectorLength: 0.2,
      vibrationG: null,
      vibrationIntensity: 0,
      vibrationRippleAmplitude: 0.05,
      vibrationRippleSpeed: 0.5,
      tiltDeg: null,
      mastTiltRad: 0,
      soilMoisturePct: null,
      porePressureKpa: null,
      temperatureC: null,
      humidityPct: null,
      riskLevel: riskLevel || null,
      provenance: { source: "unconnected" },
    };
  }

  const qualityFlag = (telemetry.quality_flag || "NORMAL").toUpperCase();
  const isAnomaly = qualityFlag === "ANOMALY";

  let status: "LIVE" | "STALE" | "ANOMALY" | "OFFLINE" = "LIVE";
  if (isStale) {
    status = "STALE";
  } else if (isAnomaly) {
    status = "ANOMALY";
  }

  const { intensity: rainIntensity, particleCount: rainCount } = calculateRainfallVisuals(
    telemetry.rainfall_mm_hr
  );
  const { intensity: moveIntensity, vectorLength: moveVecLen } = calculateMovementVisuals(
    telemetry.ground_movement_mm
  );
  const {
    intensity: vibIntensity,
    rippleAmplitude: vibAmp,
    rippleSpeed: vibSpd,
  } = calculateVibrationVisuals(telemetry.vibration_g);
  const tiltRad = calculateTiltVisuals(telemetry.tilt_deg);

  return {
    sensorId: telemetry.sensor_id || sensorId,
    name,
    locationKey,
    latitude: lat,
    longitude: lon,
    elevationM: elev,
    status,
    isStale,
    isAnomaly,
    timestamp: telemetry.timestamp || null,
    rainfallMmHr: telemetry.rainfall_mm_hr ?? null,
    rainfallIntensity: rainIntensity,
    rainfallParticleCount: rainCount,
    groundMovementMm: telemetry.ground_movement_mm ?? null,
    movementIntensity: moveIntensity,
    movementVectorLength: moveVecLen,
    vibrationG: telemetry.vibration_g ?? null,
    vibrationIntensity: vibIntensity,
    vibrationRippleAmplitude: vibAmp,
    vibrationRippleSpeed: vibSpd,
    tiltDeg: telemetry.tilt_deg ?? null,
    mastTiltRad: tiltRad,
    soilMoisturePct: telemetry.soil_moisture_pct ?? null,
    porePressureKpa: telemetry.pore_pressure_kpa ?? null,
    temperatureC: telemetry.temperature_c ?? null,
    humidityPct: telemetry.humidity_pct ?? null,
    riskLevel: riskLevel || null,
    provenance: {
      scenario: telemetry.scenario || "live",
      source: telemetry.source || "in_situ_sensor",
      qualityFlag,
    },
  };
}
