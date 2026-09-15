"use client";

import React from "react";
import { MapPin, TrendingUp, Minus, ShieldAlert } from "lucide-react";
import { PilotLocationConfig } from "../dashboard/DashboardContext";
import { RiskAssessmentRecord } from "../../lib/api";

export const RiskSummary: React.FC<{
  config: PilotLocationConfig;
  risk: RiskAssessmentRecord | null;
}> = ({ config, risk }) => {
  const score = risk?.risk_score ?? (config.key === "guwahati" ? 48 : config.key === "shillong" ? 63 : 68);
  const severity = risk?.risk_level ?? (config.key === "guwahati" ? "MODERATE" : "HIGH");
  const trend = risk?.trend ?? (config.key === "tawang" ? "STABLE" : "SLOW_INCREASE");

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return {
          badge: "bg-red-50 text-red-600 border-red-200 font-bold",
          scoreText: "text-red-600",
          barColor: "bg-red-500",
        };
      case "HIGH":
        return {
          badge: "bg-amber-50 text-amber-600 border-amber-200 font-semibold",
          scoreText: "text-amber-600",
          barColor: "bg-amber-500",
        };
      case "MODERATE":
        return {
          badge: "bg-yellow-50 text-yellow-600 border-yellow-200",
          scoreText: "text-yellow-600",
          barColor: "bg-yellow-500",
        };
      case "LOW":
      default:
        return {
          badge: "bg-green-500/15 text-green-600 border-green-200",
          scoreText: "text-green-600",
          barColor: "bg-green-500",
        };
    }
  };

  const styles = getSeverityStyle(severity);

  return (
    <div className="bg-white border border-gray-200 rounded p-4 sm:p-5">
      {/* Top Location Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-200 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-accent" />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 uppercase tracking-tight font-mono">
              {config.name}
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 border border-gray-300 text-gray-600">
              {config.sensor_id}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-mono">
            {config.district}, {config.state} • {config.latitude.toFixed(4)}°N, {config.longitude.toFixed(4)}°E • Elevation: {config.elevation_m}m • Slope: {config.slope_deg}°
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase border tracking-wider ${styles.badge}`}>
            {severity} HAZARD
          </span>
        </div>
      </div>

      {/* Main Score Block */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        {/* Score Display */}
        <div className="sm:col-span-1 p-3 bg-gray-50 border border-gray-200 rounded">
          <span className="text-[11px] font-mono text-gray-500 font-medium text-gray-400 block">
            Current Landslide Hazard Index
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-4xl font-bold font-mono ${styles.scoreText}`}>{score}</span>
            <span className="text-sm font-mono text-gray-500">/ 100</span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-2">
            <div className={`h-full ${styles.barColor}`} style={{ width: `${score}%` }}></div>
          </div>
        </div>

        {/* Trend & Movement State */}
        <div className="p-3 bg-gray-50 border border-gray-200 rounded flex flex-col justify-between">
          <span className="text-[11px] font-mono text-gray-500 font-medium text-gray-400">Risk Trend</span>
          <div className="mt-2 flex items-center gap-2">
            {trend === "SLOW_INCREASE" || trend === "RAPID_INCREASE" ? (
              <>
                <TrendingUp className="w-5 h-5 text-amber-600" />
                <span className="text-base font-bold font-mono text-amber-600">INCREASING</span>
              </>
            ) : (
              <>
                <Minus className="w-5 h-5 text-gray-500" />
                <span className="text-base font-bold font-mono text-gray-700">CONDITIONS STABLE</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {trend === "SLOW_INCREASE" || trend === "RAPID_INCREASE"
              ? "Sustained monsoon rain accumulation accelerating hazard score"
              : "No rapid shear displacement or pore pressure spike detected"}
          </p>
        </div>

        {/* Operational State Directive */}
        <div className="p-3 bg-gray-50 border border-gray-200 rounded flex flex-col justify-between">
          <span className="text-[11px] font-mono text-gray-500 font-medium text-gray-400">Control Directive</span>
          <div className="mt-2">
            <span className="text-xs font-mono font-semibold text-gray-700 uppercase">
              {score > 50 ? "LEVEL 2 MONITORING ACTIVE" : "ROUTINE SURVEILLANCE"}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {score > 50
              ? "High hazard alert. Maintain 1Hz telemetry and notify district emergency control."
              : "Normal baseline. Regular geotechnical sensor sampling active."}
          </p>
        </div>
      </div>
    </div>
  );
};
