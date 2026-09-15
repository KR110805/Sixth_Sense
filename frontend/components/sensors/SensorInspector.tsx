"use client";

import React, { useState } from "react";
import {
  Radio,
  Activity,
  Clock,
  Database,
  ShieldCheck,
  AlertTriangle,
  Compass,
  Layers,
  ChevronDown,
  ChevronUp,
  MapPin,
  Crosshair,
} from "lucide-react";
import { useDashboard, PILOT_LOCATIONS } from "../dashboard/DashboardContext";
import { telemetryToVisualState } from "./telemetryVisualMapping";

interface SensorInspectorProps {
  onFocusSensor?: (sensorId: string) => void;
}

export const SensorInspector: React.FC<SensorInspectorProps> = ({ onFocusSensor }) => {
  const {
    selectedLocation,
    selectedConfig,
    activeSensorTelemetry,
    isTelemetryStale,
    riskSummary,
  } = useDashboard();

  const [showTechnicalData, setShowTechnicalData] = useState(false);

  // Compute visual state using deterministic mapper
  const visualState = telemetryToVisualState(
    activeSensorTelemetry,
    selectedConfig,
    isTelemetryStale,
    riskSummary?.locations.find((l) => l.location === selectedConfig.name)?.risk_level
  );

  const riskData = riskSummary?.locations.find((l) => l.location === selectedConfig.name);
  
  // Data Quality Metric (Number of active key channels)
  const keyChannels = [
    activeSensorTelemetry?.rainfall_mm_hr,
    activeSensorTelemetry?.ground_movement_mm,
    activeSensorTelemetry?.vibration_g,
    activeSensorTelemetry?.tilt_deg,
    activeSensorTelemetry?.pore_pressure_kpa,
    activeSensorTelemetry?.soil_moisture_pct,
  ];
  const activeChannelCount = keyChannels.filter(c => c != null).length;
  const dataQuality = activeChannelCount >= 5 ? "FULL" : activeChannelCount >= 3 ? "DEGRADED" : "MINIMAL";

  const formatTimestamp = (ts?: string | null) => {
    if (!ts) return "UNAVAILABLE";
    try {
      const d = new Date(ts);
      return (
        d.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }) + " IST"
      );
    } catch {
      return ts;
    }
  };

  const renderValue = (
    val: number | null | undefined,
    unit: string,
    decimals = 2
  ) => {
    if (val == null) {
      return <span className="text-gray-400 font-normal">UNAVAILABLE</span>;
    }
    return (
      <span>
        {val.toFixed(decimals)} <span className="text-[10px] text-gray-500">{unit}</span>
      </span>
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3.5 text-xs font-mono select-none">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-gray-200 pb-3">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium text-gray-400">
            <span>Monitoring Station</span>
            <span>•</span>
            <span className="text-accent font-bold">{visualState.sensorId}</span>
          </div>
          <h3 className="text-base font-bold text-gray-900 uppercase tracking-tight mt-0.5">
            {visualState.name}
          </h3>
          <p className="text-[11px] text-gray-500 font-sans mt-0.5">
            {selectedConfig.district}, {selectedConfig.state}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded text-[10px] font-bold font-medium text-gray-400 border ${
              visualState.status === "ANOMALY"
                ? "bg-red-50 text-red-600 border-red-200 animate-pulse"
                : visualState.status === "STALE"
                ? "bg-amber-50 text-amber-600 border-amber-200"
                : visualState.status === "LIVE"
                ? "bg-green-500/15 text-green-600 border-emerald-500/30"
                : "bg-gray-100 text-gray-500 border-gray-300"
            }`}
          >
            ● {visualState.status}
          </span>

          {onFocusSensor && (
            <button
              onClick={() => onFocusSensor(visualState.sensorId)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 text-[10px] border border-gray-300 transition-colors"
            >
              <Crosshair className="w-3 h-3 text-accent" />
              <span>Focus in 3D</span>
            </button>
          )}
        </div>
      </div>

      {/* Geospatial Site Metadata */}
      <div className="grid grid-cols-2 gap-2 p-2 bg-gray-50 rounded border border-gray-200 text-[11px]">
        <div>
          <span className="text-gray-400 text-[10px] block">Coordinates:</span>
          <span className="text-gray-600">
            {selectedConfig.latitude.toFixed(4)}°N, {selectedConfig.longitude.toFixed(4)}°E
          </span>
        </div>
        <div>
          <span className="text-gray-400 text-[10px] block">Elevation &amp; Slope:</span>
          <span className="text-gray-600">
            {selectedConfig.elevation_m}m • {selectedConfig.slope_deg}°
          </span>
        </div>
      </div>

      {/* Operational Risk Context */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2 bg-gray-50/40 rounded border border-gray-100 text-[11px]">
          <span className="text-gray-400 text-[10px] block font-medium text-gray-400 mb-1">Location Risk</span>
          {riskData ? (
            <div>
              <div className="flex items-center gap-1.5 font-bold">
                <span className={riskData.risk_level === 'CRITICAL' ? 'text-red-600' : riskData.risk_level === 'HIGH' ? 'text-amber-600' : 'text-green-600'}>
                  {riskData.risk_level}
                </span>
                <span className="text-gray-600">({riskData.risk_score}/100)</span>
              </div>
              <div className="text-[9px] text-gray-400 mt-0.5 truncate">
                {riskData.top_contributing_factors[0]?.name || "Nominal conditions"}
              </div>
            </div>
          ) : (
            <span className="text-gray-400 font-bold">UNAVAILABLE</span>
          )}
        </div>

        <div className="p-2 bg-gray-50/40 rounded border border-gray-100 text-[11px]">
          <span className="text-gray-400 text-[10px] block font-medium text-gray-400 mb-1">Data Quality</span>
          <div>
            <div className={`font-bold flex items-center gap-1.5 ${
              dataQuality === 'FULL' ? 'text-green-600' : dataQuality === 'DEGRADED' ? 'text-amber-600' : 'text-red-600'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{dataQuality}</span>
            </div>
            <div className="flex items-center gap-1 text-[9px] text-gray-400 mt-0.5">
              <span>SUSC ✓</span>
              <span>RSF ✓</span>
              <span>ENV ✓</span>
            </div>
          </div>
        </div>
      </div>

      {/* Last Telemetry Time */}
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-gray-50/40 rounded border border-gray-100 text-[11px]">
        <span className="text-gray-500">Last Telemetry:</span>
        <span className="text-gray-700 font-bold">
          {formatTimestamp(visualState.timestamp)}
        </span>
      </div>

      {/* Physical Telemetry Grid */}
      <div className="space-y-2">
        <span className="text-[10px] text-gray-500 font-medium text-gray-400 block font-bold">
          In-Situ Telemetry Channels
        </span>

        <div className="grid grid-cols-2 gap-2">
          {/* Rainfall */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Rainfall</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.rainfallMmHr, "mm/hr", 1)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">
              Particles: {visualState.rainfallParticleCount}
            </div>
          </div>

          {/* Soil Moisture */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Soil Moisture</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.soilMoisturePct, "%", 1)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">Volumetric VWC</div>
          </div>

          {/* Pore Water Pressure */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Pore Pressure</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.porePressureKpa, "kPa", 1)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">Piezometer head</div>
          </div>

          {/* Ground Movement */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Ground Movement</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.groundMovementMm, "mm", 2)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">
              Vector: {visualState.movementVectorLength.toFixed(1)}x
            </div>
          </div>

          {/* Vibration */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Vibration</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.vibrationG, "g", 3)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">
              Ripple: {visualState.vibrationRippleAmplitude.toFixed(2)}
            </div>
          </div>

          {/* Inclinometer Tilt */}
          <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
            <span className="text-[10px] text-gray-500 block uppercase">Inclinometer Tilt</span>
            <div className="text-sm font-bold text-gray-900 mt-0.5">
              {renderValue(visualState.tiltDeg, "°", 1)}
            </div>
            <div className="text-[9px] text-gray-400 mt-1">
              Mast: {(visualState.mastTiltRad * (180 / Math.PI)).toFixed(1)}°
            </div>
          </div>
        </div>

        {/* Ambient & Anomaly Status */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div className="p-2 bg-gray-50/40 rounded border border-gray-200 text-[10px]">
            <span className="text-gray-400 block">Ambient Temp &amp; Humidity:</span>
            <span className="text-gray-600 font-bold">
              {visualState.temperatureC != null ? `${visualState.temperatureC.toFixed(1)}°C` : "—"} / {visualState.humidityPct != null ? `${visualState.humidityPct.toFixed(1)}%` : "—"}
            </span>
          </div>

          <div className="p-2 bg-gray-50/40 rounded border border-gray-200 text-[10px]">
            <span className="text-gray-400 block">Geotechnical Anomaly:</span>
            <span
              className={`font-bold ${
                visualState.isAnomaly ? "text-red-600 animate-pulse" : "text-green-600"
              }`}
            >
              {visualState.isAnomaly ? "DETECTED" : "NORMAL"}
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Technical Data Panel */}
      <div className="border-t border-gray-200 pt-2.5">
        <button
          onClick={() => setShowTechnicalData(!showTechnicalData)}
          className="w-full flex items-center justify-between text-[11px] text-gray-500 hover:text-gray-700 transition-colors py-1"
        >
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-accent" />
            <span>Technical Provenance &amp; Raw Telemetry</span>
          </div>
          {showTechnicalData ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {showTechnicalData && (
          <div className="mt-2 space-y-2 text-[10px] text-gray-500 bg-gray-50 p-2.5 rounded border border-gray-200">
            <div className="flex items-center justify-between">
              <span>Database Packet ID:</span>
              <span className="text-gray-700">
                {activeSensorTelemetry?.id != null ? activeSensorTelemetry.id : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Scenario Identifier:</span>
              <span className="text-accent">
                {activeSensorTelemetry?.scenario || "nominal_live"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Telemetry Source:</span>
              <span className="text-gray-700">
                {activeSensorTelemetry?.source || "in_situ_logger"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Transport Pipeline:</span>
              <span className="text-gray-600">
                MQTT → Node-RED → FastAPI → WebSocket
              </span>
            </div>

            <div className="pt-2 border-t border-gray-200">
              <span className="block text-[9px] uppercase text-gray-400 mb-1">
                Raw Telemetry Payload:
              </span>
              <pre className="p-2 bg-white/80 rounded text-[9px] text-gray-600 overflow-x-auto max-h-36">
                {JSON.stringify(activeSensorTelemetry || visualState, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
