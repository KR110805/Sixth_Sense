"use client";

import React, { useState } from "react";
import { useDashboard, DrawerTab } from "./DashboardContext";
import {
  X,
  Database,
  Activity,
  CloudRain,
  Mountain,
  Layers,
  FileCode,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Info,
} from "lucide-react";

export const TechnicalDataDrawer: React.FC = () => {
  const {
    technicalDrawerOpen,
    setTechnicalDrawerOpen,
    technicalDrawerTab,
    setTechnicalDrawerTab,
    selectedConfig,
    activeRisk,
    activeEnv,
    activeSensorTelemetry,
    isTelemetryStale,
  } = useDashboard();

  const [copied, setCopied] = useState(false);

  if (!technicalDrawerOpen) return null;

  const handleCopyJson = (obj: any) => {
    navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
      {/* Click outside to close backdrop */}
      <div className="flex-1" onClick={() => setTechnicalDrawerOpen(false)} />

      {/* Drawer Container */}
      <div className="w-full max-w-2xl bg-white border-l border-gray-200 h-full flex flex-col shadow-lg animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/80">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-accent" />
              <h2 className="text-base font-bold text-gray-900">
                Technical Data & Provenance Inspector
              </h2>
            </div>
            <p className="text-xs text-gray-500 font-mono">
              Location: <span className="text-accent font-semibold">{selectedConfig.name}</span> (
              {selectedConfig.state}) • Node: {selectedConfig.sensor_id}
            </p>
          </div>

          <button
            id="btn-close-drawer"
            onClick={() => setTechnicalDrawerOpen(false)}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-5 border-b border-gray-200 bg-gray-50/40 text-xs font-mono">
          <button
            id="tab-telemetry"
            onClick={() => setTechnicalDrawerTab("telemetry")}
            className={`py-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              technicalDrawerTab === "telemetry"
                ? "border-cyan-400 text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Telemetry</span>
          </button>

          <button
            id="tab-environment"
            onClick={() => setTechnicalDrawerTab("environment")}
            className={`py-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              technicalDrawerTab === "environment"
                ? "border-cyan-400 text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span>Environmental</span>
          </button>

          <button
            id="tab-provenance"
            onClick={() => setTechnicalDrawerTab("provenance")}
            className={`py-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              technicalDrawerTab === "provenance"
                ? "border-cyan-400 text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Provenance</span>
          </button>

          <button
            onClick={() => setTechnicalDrawerTab("model")}
            className={`py-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              technicalDrawerTab === "model"
                ? "border-cyan-400 text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Model Math</span>
          </button>

          <button
            onClick={() => setTechnicalDrawerTab("json")}
            className={`py-2.5 px-3 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              technicalDrawerTab === "json"
                ? "border-cyan-400 text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-gray-600 font-mono">
          {/* TAB 1: TELEMETRY */}
          {technicalDrawerTab === "telemetry" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                <span className="text-gray-500">Node Sensor Telemetry</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    isTelemetryStale
                      ? "bg-amber-950/60 text-amber-300 border-amber-800"
                      : "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                  }`}
                >
                  {isTelemetryStale ? "STALE TELEMETRY" : "LIVE STREAM"}
                </span>
              </div>

              {activeSensorTelemetry ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Sensor ID</span>
                    <div className="text-sm font-bold text-gray-700">{activeSensorTelemetry.sensor_id}</div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Timestamp</span>
                    <div className="text-xs font-bold text-gray-700">
                      {new Date(activeSensorTelemetry.timestamp).toLocaleTimeString()}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Ground Movement</span>
                    <div className="text-sm font-bold text-amber-600">
                      {activeSensorTelemetry.ground_movement_mm != null
                        ? `${activeSensorTelemetry.ground_movement_mm.toFixed(2)} mm`
                        : "--"}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Vibration</span>
                    <div className="text-sm font-bold text-amber-600">
                      {activeSensorTelemetry.vibration_g != null
                        ? `${activeSensorTelemetry.vibration_g.toFixed(3)} g`
                        : "--"}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Tilt Angle</span>
                    <div className="text-sm font-bold text-gray-700">
                      {activeSensorTelemetry.tilt_deg != null
                        ? `${activeSensorTelemetry.tilt_deg.toFixed(2)}°`
                        : "--"}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Local Rain Rate</span>
                    <div className="text-sm font-bold text-accent">
                      {activeSensorTelemetry.rainfall_mm_hr != null
                        ? `${activeSensorTelemetry.rainfall_mm_hr.toFixed(1)} mm/hr`
                        : "--"}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Soil Moisture</span>
                    <div className="text-sm font-bold text-gray-700">
                      {activeSensorTelemetry.soil_moisture_pct != null
                        ? `${activeSensorTelemetry.soil_moisture_pct.toFixed(1)}%`
                        : "--"}
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <span className="text-gray-400 text-[10px]">Pore Pressure</span>
                    <div className="text-sm font-bold text-green-600">
                      {activeSensorTelemetry.pore_pressure_kpa != null
                        ? `${activeSensorTelemetry.pore_pressure_kpa.toFixed(1)} kPa`
                        : "--"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-gray-500 text-center">
                  Waiting for telemetry message on MQTT topic ner/telemetry/{selectedConfig.key}...
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ENVIRONMENTAL */}
          {technicalDrawerTab === "environment" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                <span className="text-gray-500">Spatially Aligned Environmental Features</span>
                <span className="text-[10px] text-green-600 font-bold">MOSDAC & CartoDEM</span>
              </div>

              {activeEnv ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Rainfall (1h Rate)</span>
                      <div className="text-sm font-bold text-accent">
                        {activeEnv.rainfall_mm_hr != null ? `${activeEnv.rainfall_mm_hr.toFixed(1)} mm/hr` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Rainfall (3h)</span>
                      <div className="text-sm font-bold text-accent">
                        {activeEnv.rainfall_3h_mm != null ? `${activeEnv.rainfall_3h_mm.toFixed(1)} mm` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Rainfall (24h)</span>
                      <div className="text-sm font-bold text-accent">
                        {activeEnv.rainfall_24h_mm != null ? `${activeEnv.rainfall_24h_mm.toFixed(1)} mm` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Rainfall (72h)</span>
                      <div className="text-sm font-bold text-accent">
                        {activeEnv.rainfall_72h_mm != null ? `${activeEnv.rainfall_72h_mm.toFixed(1)} mm` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Terrain Elevation</span>
                      <div className="text-sm font-bold text-amber-600">
                        {activeEnv.elevation_m != null ? `${activeEnv.elevation_m.toFixed(1)} m` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Slope Angle</span>
                      <div className="text-sm font-bold text-amber-600">
                        {activeEnv.slope_deg != null ? `${activeEnv.slope_deg.toFixed(1)}°` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Slope Aspect</span>
                      <div className="text-sm font-bold text-gray-700">
                        {activeEnv.aspect_deg != null ? `${activeEnv.aspect_deg.toFixed(1)}°` : "--"}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <span className="text-gray-400 text-[10px]">Terrain Curvature</span>
                      <div className="text-sm font-bold text-gray-700">
                        {activeEnv.curvature != null ? activeEnv.curvature.toFixed(4) : "--"}
                      </div>
                    </div>
                  </div>

                  {/* Unavailable channels */}
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 text-xs font-bold">Soil Wetness Index</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-300">
                        UNAVAILABLE
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400">
                      MOSDAC product latitude bounds (5°N–24°N) do not cover North East coordinates (25.5°N–27.6°N). Preserved as null.
                    </p>
                  </div>

                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500 text-xs font-bold">Satellite Coherence Change</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-300">
                        UNAVAILABLE
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400">
                      Fresh SAR interferogram pair not acquired in current ingestion cycle. Preserved as null.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-gray-500 text-center">
                  Loading environmental observations...
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROVENANCE */}
          {technicalDrawerTab === "provenance" && (
            <div className="space-y-4">
              <div className="pb-2 border-b border-gray-200 text-gray-500">
                Official Data Provenance & Verification Metadata
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-accent">MOSDAC GSMaP_ISRO Precipitation</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                      AUTHENTIC
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    ISRO/JAXA GSMaP hourly gauge-corrected satellite rainfall with 0.1° spatial resolution.
                  </p>
                  <div className="text-[10px] text-gray-400">
                    URL: mosdac.gov.in/gsmap-isro-rain • IMD Gauge Calibration
                  </div>
                </div>

                <div className="p-3.5 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">Bhuvan CartoDEM (30m)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                      AUTHENTIC
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    Digital Elevation Model derived from Cartosat-1 stereo pairs, resampled to 30m resolution for slope, curvature and aspect.
                  </p>
                  <div className="text-[10px] text-gray-400">
                    URL: bhuvan-app3.nrsc.gov.in/data/download • ISRO National Remote Sensing Centre
                  </div>
                </div>

                <div className="p-3.5 bg-gray-50 rounded-lg border border-gray-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-600">IoT Telemetry Sensors</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-accent border border-cyan-800">
                      HARDWARE / SIMULATOR
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    Tri-axial accelerometer, linear displacement sensor, tilt sensor, and pore-pressure transducer streaming via MQTT.
                  </p>
                  <div className="text-[10px] text-gray-400">
                    MQTT Broker: Mosquitto on port 1883 • Topics: ner/telemetry/&#123;location&#125;
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MODEL MATH */}
          {technicalDrawerTab === "model" && (
            <div className="space-y-4">
              <div className="pb-2 border-b border-gray-200 text-gray-500">
                Mathematical Model Formulation & Active Weights
              </div>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
                <div className="text-accent font-bold">Standard Risk Formulation (0–100):</div>
                <div className="text-gray-700 leading-relaxed text-[11px] bg-white p-2.5 rounded border border-gray-200">
                  risk_score = 0.30×S_terrain + 0.25×A_rainfall + 0.20×I_soil + 0.15×A_ground + 0.10×C_satellite
                </div>

                <div className="text-gray-500 text-[11px] pt-1 leading-relaxed">
                  When optional channels (soil, satellite) are UNAVAILABLE, active channels are re-weighted dynamically:
                  <div className="mt-1 font-bold text-accent">
                    active_weight_sum = 0.30 (Terrain) + 0.25 (Rain) + 0.15 (Ground) = 0.70
                  </div>
                  Normalized score = (raw_sum / 0.70) × 100.
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
                <div className="text-gray-600 font-bold">Severity Classification:</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded bg-emerald-950/40 border border-emerald-800 text-emerald-300">
                    <span className="font-bold">LOW:</span> 0 – 20
                  </div>
                  <div className="p-2 rounded bg-yellow-950/40 border border-yellow-800 text-yellow-300">
                    <span className="font-bold">MODERATE:</span> 21 – 50
                  </div>
                  <div className="p-2 rounded bg-amber-950/40 border border-amber-800 text-amber-300">
                    <span className="font-bold">HIGH:</span> 51 – 75
                  </div>
                  <div className="p-2 rounded bg-rose-950/40 border border-rose-800 text-rose-300">
                    <span className="font-bold">CRITICAL:</span> 76 – 100
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 pt-1">
                  Thresholds aligned with NDMA & GSI landslide early warning standard operating procedures.
                </p>
              </div>
            </div>
          )}

          {/* TAB 5: RAW JSON */}
          {technicalDrawerTab === "json" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                <span className="text-gray-500">Raw Risk & Telemetry API Payloads</span>
                <button
                  onClick={() => handleCopyJson({ activeRisk, activeEnv, activeSensorTelemetry })}
                  className="px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 text-[10px] flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? "Copied" : "Copy All JSON"}</span>
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-gray-400 text-[10px]">Risk Assessment Record:</span>
                <pre className="p-3 bg-gray-50 text-accent rounded-lg border border-gray-200 text-[10px] overflow-x-auto max-h-56">
                  {JSON.stringify(activeRisk, null, 2)}
                </pre>
              </div>

              <div className="space-y-2">
                <span className="text-gray-400 text-[10px]">Live Sensor Telemetry:</span>
                <pre className="p-3 bg-gray-50 text-amber-300 rounded-lg border border-gray-200 text-[10px] overflow-x-auto max-h-56">
                  {JSON.stringify(activeSensorTelemetry, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50/80 flex items-center justify-between text-gray-500 text-xs font-mono">
          <span>Strict Non-Fabrication Policy Enforced</span>
          <button
            onClick={() => setTechnicalDrawerOpen(false)}
            className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
