"use client";

import React from "react";
import { useDashboard } from "./DashboardContext";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  HelpCircle,
  FileCode,
  AlertTriangle,
  ShieldAlert,
  MapPin,
} from "lucide-react";

export const RiskLocationSummary: React.FC = () => {
  const {
    selectedConfig,
    activeRisk,
    openTechnicalDrawerWithTab,
  } = useDashboard();

  const getSeverityStyle = (severity?: string) => {
    switch (severity) {
      case "CRITICAL":
        return {
          badge: "bg-rose-950/80 text-rose-300 border-rose-700/80",
          text: "text-rose-400",
          border: "border-rose-900/60",
          glow: "shadow-rose-950/40",
        };
      case "HIGH":
        return {
          badge: "bg-amber-950/80 text-amber-300 border-amber-700/80",
          text: "text-amber-600",
          border: "border-amber-900/60",
          glow: "shadow-amber-950/40",
        };
      case "MODERATE":
        return {
          badge: "bg-yellow-950/80 text-yellow-300 border-yellow-700/80",
          text: "text-yellow-600",
          border: "border-yellow-900/60",
          glow: "shadow-yellow-950/40",
        };
      case "LOW":
      default:
        return {
          badge: "bg-emerald-950/80 text-emerald-300 border-emerald-700/80",
          text: "text-green-600",
          border: "border-emerald-900/60",
          glow: "shadow-emerald-950/40",
        };
    }
  };

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case "CRITICAL_SPIKE":
      case "RAPID_INCREASE":
      case "SLOW_INCREASE":
        return <TrendingUp className="w-4 h-4 text-rose-400" />;
      case "DECREASING":
        return <TrendingDown className="w-4 h-4 text-green-600" />;
      case "STABLE":
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTrendLabel = (trend?: string) => {
    switch (trend) {
      case "CRITICAL_SPIKE":
        return "Critical Accelerating Spike";
      case "RAPID_INCREASE":
        return "Risk Increasing Rapidly";
      case "SLOW_INCREASE":
        return "Gradual Risk Escalation";
      case "DECREASING":
        return "Conditions Improving";
      case "STABLE":
      default:
        return "Risk Conditions Stable";
    }
  };

  // Convert technical driver names to clean operator-first names without raw numbers
  const getCleanDriverName = (rawName: string) => {
    if (rawName.includes("Precipitation")) return "Heavy Antecedent Rainfall";
    if (rawName.includes("Terrain")) return "Steep Mountainous Slope";
    if (rawName.includes("Geotechnical")) return "Subsurface Ground Kinematics";
    if (rawName.includes("Soil")) return "Soil Moisture Saturation";
    return rawName;
  };

  const styles = getSeverityStyle(activeRisk?.risk_level);

  const scrollToDrivers = () => {
    const el = document.getElementById("why-is-risk-high");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className={`bg-white/70 border ${styles.border} rounded-xl p-5 shadow-sm flex flex-col justify-between relative`}>
      {/* Top Meta Line */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-accent" />
          <span className="text-sm font-bold text-gray-900 font-medium">
            {selectedConfig.name}
          </span>
          <span className="text-[11px] font-mono text-gray-500">
            ({selectedConfig.district}, {selectedConfig.state})
          </span>
        </div>
        <span className="text-[10px] font-mono text-gray-400 uppercase">
          Station Node: {selectedConfig.sensor_id}
        </span>
      </div>

      {/* Main Situation Readout */}
      <div className="my-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* Risk Score Dial (5 cols) */}
        <div className="sm:col-span-5 space-y-1">
          <div className="text-[10px] font-medium text-gray-400 text-gray-500">
            Current Landslide Hazard Index
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-4xl sm:text-5xl font-extrabold font-mono tracking-tight ${styles.text}`}>
              {activeRisk ? activeRisk.risk_score : "--"}
            </span>
            <span className="text-gray-400 font-mono text-sm">/ 100</span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded border uppercase ${styles.badge}`}>
              {activeRisk ? `${activeRisk.risk_level} RISK` : "SYNCING"}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono text-gray-600">
              {getTrendIcon(activeRisk?.trend)}
              <span>{getTrendLabel(activeRisk?.trend)}</span>
            </div>
          </div>
        </div>

        {/* Primary Hazard Drivers (7 cols) */}
        <div className="sm:col-span-7 sm:border-l sm:border-gray-200 sm:pl-4 space-y-2">
          <div className="text-[10px] font-medium text-gray-400 text-gray-500">
            Primary Risk Factors (Operator Summary)
          </div>

          <div className="space-y-1.5">
            {activeRisk?.top_contributing_factors.map((factor, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs py-1 px-2 rounded bg-gray-50 border border-gray-100"
              >
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-gray-100 text-[10px] font-mono font-bold flex items-center justify-center text-gray-500">
                    {idx + 1}
                  </span>
                  <span className="text-gray-700 font-medium">
                    {getCleanDriverName(factor.name)}
                  </span>
                </div>
                <span className={`text-[10px] font-mono font-bold uppercase ${
                  factor.severity === "CRITICAL" ? "text-rose-400" : factor.severity === "HIGH" ? "text-amber-600" : "text-gray-500"
                }`}>
                  {factor.severity}
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-gray-500 italic">
            Physical index derived from satellite precipitation, topographic slope, and in-situ sensors.
          </p>
        </div>
      </div>

      {/* Action Prompts / Progressive Disclosure Links */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-200 text-xs">
        <button
          onClick={scrollToDrivers}
          className="flex items-center gap-1.5 text-accent hover:text-accent font-medium transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Why is this risk high? (Explainability & Attribution)</span>
        </button>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 font-mono transition-colors"
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>View Technical Data</span>
        </button>
      </div>
    </div>
  );
};
