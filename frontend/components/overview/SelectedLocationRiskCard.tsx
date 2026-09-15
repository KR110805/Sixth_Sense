"use client";

import React, { useState } from "react";
import { ShieldAlert, AlertTriangle, TrendingUp, HelpCircle, X, ChevronRight, Activity, Mountain, CloudRain, ShieldCheck } from "lucide-react";

interface LocationProfile {
  id: string;
  name: string;
  region: string;
  elevation: string;
  coordinates: string;
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  trend: "INCREASING" | "STEADY" | "DECREASING";
  primary_drivers: string[];
  rainfall_1h: number;
  rainfall_24h: number;
  slope_angle: number;
  ground_displacement: number;
  explanation: string;
}

const LOCATION_DATA: Record<string, LocationProfile> = {
  shillong: {
    id: "shillong",
    name: "Shillong",
    region: "East Khasi Hills, Meghalaya",
    elevation: "1525m MSL",
    coordinates: "25.5788° N, 91.8933° E",
    risk_score: 63,
    risk_level: "HIGH",
    trend: "INCREASING",
    primary_drivers: ["Rainfall Rate (18.4 mm/h)", "Terrain Slope (34.2°)", "Ground Shear Strain (+4.8 mm)"],
    rainfall_1h: 18.4,
    rainfall_24h: 142.5,
    slope_angle: 34.2,
    ground_displacement: 4.8,
    explanation:
      "Deterministic risk is elevated (63/100, HIGH) driven primarily by intense antecedent rainfall infiltrating steep weathered sandstone slopes (34.2°). Borehole extensometer telemetry confirms active shear strain acceleration (+4.8 mm/24h) along the mid-slope shear plane.",
  },
  guwahati: {
    id: "guwahati",
    name: "Guwahati",
    region: "Kamrup Metropolitan, Assam",
    elevation: "55m MSL",
    coordinates: "26.1445° N, 91.7362° E",
    risk_score: 24,
    risk_level: "LOW",
    trend: "STEADY",
    primary_drivers: ["Gentle Urban Slopes (18.5°)", "Adequate Drainage Capacity", "Nominal Ground Creep"],
    rainfall_1h: 6.2,
    rainfall_24h: 38.0,
    slope_angle: 18.5,
    ground_displacement: 0.2,
    explanation:
      "All physical indicators remain nominal (24/100, LOW). Rainfall intensity is moderate (6.2 mm/h) and slope angles in the urban sector do not exhibit kinematic shear displacement.",
  },
  tawang: {
    id: "tawang",
    name: "Tawang",
    region: "Tawang Ridge, Arunachal Pradesh",
    elevation: "3048m MSL",
    coordinates: "27.5860° N, 91.8594° E",
    risk_score: 54,
    risk_level: "HIGH",
    trend: "INCREASING",
    primary_drivers: ["Extreme Alpine Slope (38.5°)", "Snowpack Saturation", "Road Cut Destabilization"],
    rainfall_1h: 12.0,
    rainfall_24h: 96.0,
    slope_angle: 38.5,
    ground_displacement: 2.1,
    explanation:
      "High terrain susceptibility (38.5° gorge slope) combined with cold-front rainfall infiltration maintains an elevated hazard index (54/100, HIGH). Precautionary monitoring is advised for alpine arterial passes.",
  },
};

interface SelectedLocationRiskCardProps {
  selectedLocation: string;
  onLocationChange: (loc: string) => void;
}

export const SelectedLocationRiskCard: React.FC<SelectedLocationRiskCardProps> = ({
  selectedLocation,
  onLocationChange,
}) => {
  const [showWhyModal, setShowWhyModal] = useState(false);
  const loc = LOCATION_DATA[selectedLocation] || LOCATION_DATA["shillong"];

  const getSeverityBadge = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-red-50 text-red-600 border-red-200 animate-pulse";
      case "HIGH":
        return "bg-amber-50 text-amber-600 border-amber-500/40";
      case "MODERATE":
        return "bg-yellow-500/20 text-yellow-600 border-yellow-500/30";
      default:
        return "bg-green-50 text-green-600 border-emerald-500/30";
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 text-gray-900 shadow-sm">
      {/* Header with Title and Live System Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-sm tracking-wide text-gray-900">SIH26001</span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-green-50 border border-emerald-500/30 text-green-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              LIVE SYSTEM
            </span>
          </div>
          <h2 className="text-base font-bold text-gray-900 mt-0.5 tracking-tight">
            LIVE ENVIRONMENTAL MONITORING
          </h2>
          <p className="text-xs text-gray-500 font-mono">
            Deterministic multi-source physical observation foundation
          </p>
        </div>

        {/* Location Selector */}
        <div className="flex items-center gap-1.5 bg-gray-50 p-1 border border-gray-200 rounded font-mono text-xs">
          {(["shillong", "guwahati", "tawang"] as const).map((id) => (
            <button
              key={id}
              onClick={() => onLocationChange(id)}
              className={`px-3 py-1 rounded transition uppercase font-semibold text-[11px] ${
                selectedLocation === id
                  ? "bg-gray-100 text-accent border border-gray-300 shadow-inner"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Location Hero Panel */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Risk Score Highlight */}
        <div className="lg:col-span-4 p-4 bg-gray-50 border border-gray-200/90 rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-500 text-xs font-mono">
            <span className="font-medium text-gray-400">CURRENT RISK</span>
            <span className="text-[10px] text-gray-400">{loc.coordinates}</span>
          </div>
          <div className="my-2 flex items-baseline gap-3">
            <span className="text-4xl font-extrabold font-mono tracking-tight text-gray-900">
              {loc.risk_score}
            </span>
            <span className="text-gray-400 font-mono text-sm">/ 100</span>
            <span
              className={`font-mono text-xs px-2 py-0.5 rounded border font-bold font-medium text-gray-400 ${getSeverityBadge(
                loc.risk_level
              )}`}
            >
              {loc.risk_level}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-200 font-mono">
            <div className="flex items-center gap-1.5 text-amber-600">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Trend: {loc.trend === "INCREASING" ? "↑ Increasing" : "→ Steady"}</span>
            </div>
            <span className="text-gray-400 text-[11px]">{loc.elevation}</span>
          </div>
        </div>

        {/* Primary Drivers Breakdown */}
        <div className="lg:col-span-8 p-4 bg-gray-50 border border-gray-200 rounded flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-mono text-gray-500 pb-1.5 border-b border-gray-100">
              <span className="font-medium text-gray-400">PRIMARY ENVIRONMENTAL DRIVERS</span>
              <button
                onClick={() => setShowWhyModal(true)}
                className="text-accent hover:text-accent flex items-center gap-1 text-[11px] font-semibold underline underline-offset-2"
              >
                <span>Why is risk increasing?</span>
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
              <div className="p-2 bg-white/80 border border-gray-200 rounded">
                <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
                  <CloudRain className="w-3.5 h-3.5 text-accent" />
                  <span>Rainfall Rate</span>
                </div>
                <div className="mt-1 font-bold text-gray-900 text-sm">{loc.rainfall_1h} mm/hr</div>
                <div className="text-[10px] text-gray-400">24h sum: {loc.rainfall_24h} mm</div>
              </div>

              <div className="p-2 bg-white/80 border border-gray-200 rounded">
                <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
                  <Mountain className="w-3.5 h-3.5 text-amber-600" />
                  <span>Slope Gradient</span>
                </div>
                <div className="mt-1 font-bold text-gray-900 text-sm">{loc.slope_angle}°</div>
                <div className="text-[10px] text-gray-400">CartoDEM 30m Grid</div>
              </div>

              <div className="p-2 bg-white/80 border border-gray-200 rounded">
                <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
                  <Activity className="w-3.5 h-3.5 text-green-600" />
                  <span>Ground Creep</span>
                </div>
                <div className="mt-1 font-bold text-gray-900 text-sm">+{loc.ground_displacement} mm</div>
                <div className="text-[10px] text-gray-400">Borehole Extensometer</div>
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-gray-600 font-sans leading-relaxed line-clamp-2">
            {loc.explanation}
          </p>
        </div>
      </div>

      {/* "Why is risk increasing?" Modal */}
      {showWhyModal && (
        <div className="fixed inset-0 z-50 bg-gray-50/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-300 rounded-lg max-w-xl w-full p-5 shadow-lg text-gray-700">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <h3 className="font-mono font-bold text-sm text-gray-900 uppercase">
                  Risk Reassessment Explanation — {loc.name}
                </h3>
              </div>
              <button
                onClick={() => setShowWhyModal(false)}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-3 bg-gray-50 border border-gray-200 rounded font-mono">
                <div className="flex items-center justify-between text-gray-500 text-[11px] mb-1">
                  <span>DETERMINISTIC FORMULA ASSESSMENT</span>
                  <span className="text-amber-600 font-bold">{loc.risk_score} / 100 ({loc.risk_level})</span>
                </div>
                <p className="text-gray-600 font-sans leading-relaxed">
                  {loc.explanation}
                </p>
              </div>

              <div>
                <h4 className="font-mono text-gray-500 text-[11px] uppercase mb-2 font-semibold">
                  Contributing Physical Indicators
                </h4>
                <div className="space-y-1.5 font-mono">
                  {loc.primary_drivers.map((driver, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-gray-50 border border-gray-200 rounded flex items-center justify-between text-gray-600"
                    >
                      <span>{driver}</span>
                      <span className="text-[10px] text-accent font-semibold uppercase">Active Contributor</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2.5 bg-gray-50 border border-gray-200 rounded text-[11px] text-gray-500 font-mono">
                <span className="text-gray-600 font-semibold">Scientific Baseline: </span>
                Multi-channel physical convergence. Score indicates degree of multi-source corroboration, NOT a black-box AI prediction probability.
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-gray-200 flex items-center justify-end">
              <button
                onClick={() => setShowWhyModal(false)}
                className="px-4 py-1.5 bg-gray-100 hover:bg-gray-100 text-gray-700 rounded text-xs font-mono"
              >
                Close Explanation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
