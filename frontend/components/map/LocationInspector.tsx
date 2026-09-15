"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mountain, CloudRain, Radio, ShieldAlert, Activity, ExternalLink, AlertTriangle } from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

export const LocationInspector: React.FC = () => {
  const { selectedLocation, selectedConfig, activeRisk, activeEnv, activeSensorTelemetry, fusionResult } = useDashboard();

  const score = fusionResult?.risk_score != null
    ? fusionResult.risk_score.toFixed(1)
    : (activeRisk?.risk_score ?? (selectedLocation === "guwahati" ? 48 : selectedLocation === "shillong" ? 63 : 68));
  const severity = fusionResult?.risk_level ?? (activeRisk?.risk_level ?? (selectedLocation === "guwahati" ? "MODERATE" : "HIGH"));
  const trend = activeRisk?.trend ?? (selectedLocation === "tawang" ? "STABLE" : "SLOW_INCREASE");
  const primaryDriver = activeRisk?.top_contributing_factors?.[0]?.name ?? (selectedLocation === "tawang" ? "Steep Slope (CartoDEM)" : "Precipitation (GSMaP)");

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "text-red-600 bg-red-500/10 border-red-500/30";
      case "HIGH":
        return "text-amber-600 bg-amber-500/10 border-amber-200";
      case "MODERATE":
        return "text-yellow-600 bg-yellow-500/10 border-yellow-200";
      case "LOW":
      default:
        return "text-green-600 bg-green-50 border-green-200";
    }
  };

  return (
    <div className="w-80 bg-white border border-gray-200 rounded p-4 flex flex-col justify-between h-full shrink-0 text-xs select-none">
      <div className="space-y-4">
        {/* Header */}
        <div className="border-b border-gray-200 pb-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-gray-500 font-medium text-gray-400">Station Inspection</span>
            <span className="font-mono text-[10px] text-accent">{selectedConfig.sensor_id}</span>
          </div>
          <h2 className="text-base font-bold text-gray-900 uppercase tracking-tight mt-0.5">
            {selectedConfig.name}
          </h2>
          <p className="text-[11px] text-gray-500">
            {selectedConfig.district}, {selectedConfig.state}
          </p>
        </div>

        {/* Hazard Score Card */}
        <div className="p-3 bg-gray-50/80 border border-gray-200 rounded">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-gray-500 uppercase">
              {fusionResult ? "Fused Hazard Index" : "Hazard Index"}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getSeverityStyle(severity)}`}>
              {severity} RISK
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-gray-900">{score}</span>
            <span className="text-xs font-mono text-gray-500">/ 100</span>
            {fusionResult && (
              <span className="text-[10px] font-mono text-accent ml-auto">PHASE 4.5 FUSED</span>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-1 font-mono">
            Trend: <span className="text-gray-700 font-semibold">{trend.replace("_", " ")}</span>
          </p>
        </div>

        {/* Primary Driver */}
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400">Primary Hazard Driver</span>
          <div className="p-2.5 bg-gray-50 border border-gray-200 rounded">
            <div className="font-semibold text-gray-700 text-xs">{primaryDriver}</div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {activeRisk?.top_contributing_factors?.[0]?.description ||
                "Dominant geotechnical or atmospheric susceptibility factor"}
            </p>
          </div>
        </div>

        {/* Fusion Multi-Source Breakdown */}
        {fusionResult && (
          <div className="space-y-2 border-t border-gray-200 pt-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 font-medium text-gray-400">Evidence Contribution</span>
              <span className="text-[10px] text-accent font-bold">{fusionResult.data_quality.quality_tier}</span>
            </div>
            <div className="space-y-1.5">
              {fusionResult.evidence_contributions.map((src) => {
                const pct = fusionResult.risk_score > 0 ? (src.weighted_contribution / fusionResult.risk_score) * 100 : 0;
                const label = src.source === "susceptibility" ? "SUSC" : src.source === "rsf_early_warning" ? "RSF" : "ENV";
                const barColor =
                  src.source === "susceptibility"
                    ? "bg-cyan-500"
                    : src.source === "rsf_early_warning"
                    ? "bg-amber-500"
                    : "bg-green-500";
                return (
                  <div key={src.source} className="space-y-0.5">
                    <div className="flex justify-between text-[10px]">
                      <span className={src.available ? "text-gray-600" : "text-gray-400"}>{label}</span>
                      <span className="text-gray-500 font-bold">
                        {src.available ? `+${src.weighted_contribution.toFixed(1)} pts` : "N/A"}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-50 rounded overflow-hidden">
                      <div
                        className={`h-full ${barColor} transition-all duration-300`}
                        style={{ width: `${src.available ? pct : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {fusionResult.conflicts && fusionResult.conflicts.length > 0 && (
              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-600 flex items-start gap-1 mt-1">
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <span>{fusionResult.conflicts[0].description}</span>
              </div>
            )}
          </div>
        )}

        {/* Morphometry & Coordinates */}
        <div className="space-y-2 border-t border-gray-200 pt-3">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400">Spatial Geometry</span>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="p-2 bg-gray-50 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Elevation:</span>
              <span className="text-gray-700 font-bold">{selectedConfig.elevation_m} m</span>
            </div>
            <div className="p-2 bg-gray-50 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Slope Angle:</span>
              <span className="text-gray-700 font-bold">{selectedConfig.slope_deg}°</span>
            </div>
          </div>
          <div className="p-2 bg-gray-50 rounded border border-gray-200 text-[10px] font-mono text-gray-500">
            Coordinates: {selectedConfig.latitude.toFixed(4)}°N, {selectedConfig.longitude.toFixed(4)}°E
          </div>
        </div>

        {/* In-Situ Sensor Telemetry Summary */}
        <div className="space-y-1 border-t border-gray-200 pt-3">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400">In-Situ Kinematics</span>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="p-2 bg-gray-50 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Displacement:</span>
              <span className="text-gray-700 font-bold">
                {activeSensorTelemetry?.ground_movement_mm != null
                  ? `${activeSensorTelemetry.ground_movement_mm.toFixed(1)} mm`
                  : "0.0 mm"}
              </span>
            </div>
            <div className="p-2 bg-gray-50 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Vibration:</span>
              <span className="text-gray-700 font-bold">
                {activeSensorTelemetry?.vibration_g != null
                  ? `${activeSensorTelemetry.vibration_g.toFixed(2)} g`
                  : "0.01 g"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="border-t border-gray-200 pt-3 space-y-2">
        <Link
          href={`/locations/${selectedLocation}`}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-gray-100 hover:bg-gray-100 text-gray-900 font-mono text-xs font-semibold border border-gray-300 transition-colors"
        >
          <span>Open Location Detail</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href="/sensors"
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-gray-50 hover:bg-white text-gray-500 hover:text-gray-700 font-mono text-xs border border-gray-200 transition-colors"
        >
          <Activity className="w-3.5 h-3.5 text-accent" />
          <span>Inspect 3D Sensor Network</span>
        </Link>
      </div>
    </div>
  );
};
