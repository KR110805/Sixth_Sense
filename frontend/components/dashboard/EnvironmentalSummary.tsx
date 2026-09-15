"use client";

import React, { useState } from "react";
import { useDashboard } from "./DashboardContext";
import {
  CloudRain,
  Mountain,
  Droplets,
  Satellite,
  ChevronRight,
  Info,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

export const EnvironmentalSummary: React.FC = () => {
  const { activeEnv, selectedConfig, openTechnicalDrawerWithTab } = useDashboard();
  const [soilInfoOpen, setSoilInfoOpen] = useState(false);
  const [satelliteInfoOpen, setSatelliteInfoOpen] = useState(false);

  // Derive qualitative status
  const rainAccum = activeEnv?.rainfall_mm_hr ?? 0;
  let rainStatus = "NORMAL";
  let rainBadgeClass = "bg-emerald-950/50 text-emerald-300 border-emerald-700/50";
  if (rainAccum > 20) {
    rainStatus = "EXTREME";
    rainBadgeClass = "bg-rose-950/60 text-rose-300 border-rose-700/60";
  } else if (rainAccum > 10) {
    rainStatus = "HIGH";
    rainBadgeClass = "bg-amber-950/60 text-amber-300 border-amber-700/60";
  } else if (rainAccum > 2) {
    rainStatus = "MODERATE";
    rainBadgeClass = "bg-yellow-950/50 text-yellow-300 border-yellow-700/50";
  }

  const slope = selectedConfig.slope_deg;
  let terrainStatus = "MODERATE";
  let terrainBadgeClass = "bg-yellow-950/50 text-yellow-300 border-yellow-700/50";
  if (slope >= 35) {
    terrainStatus = "CRITICAL";
    terrainBadgeClass = "bg-rose-950/60 text-rose-300 border-rose-700/60";
  } else if (slope >= 25) {
    terrainStatus = "HIGH";
    terrainBadgeClass = "bg-amber-950/60 text-amber-300 border-amber-700/60";
  } else if (slope < 15) {
    terrainStatus = "LOW";
    terrainBadgeClass = "bg-emerald-950/50 text-emerald-300 border-emerald-700/50";
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-gray-100 text-green-600 border border-gray-300">
              <Mountain className="w-3.5 h-3.5" />
            </span>
            <h3 className="text-sm font-bold text-gray-900 font-medium">
              Environmental Conditions
            </h3>
          </div>
          <p className="text-[11px] text-gray-500 font-mono">
            Spatially aligned regional features • {selectedConfig.name}
          </p>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("environment")}
          className="text-xs text-accent hover:text-accent font-mono flex items-center gap-1 hover:underline"
        >
          <span>View All Details</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Environmental Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Channel 1: Rainfall */}
        <div className="bg-gray-50 border border-gray-200/90 rounded-lg p-3.5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-accent" />
              <span className="text-xs font-bold text-gray-700">Precipitation</span>
            </div>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${rainBadgeClass}`}>
              {rainStatus}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-gray-500">
              {rainAccum > 0 ? "Active rainfall observed" : "Dry / baseline conditions"}
            </div>
            <div className="text-[10px] font-mono text-gray-400">Source: MOSDAC GSMaP_ISRO (0.1°)</div>
          </div>

          <button
            onClick={() => openTechnicalDrawerWithTab("environment")}
            className="text-[11px] text-accent hover:text-accent font-mono flex items-center justify-between pt-1 border-t border-gray-100 hover:underline"
          >
            <span>Accumulation & Anomaly (1h–72h)</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Channel 2: Terrain Morphometry */}
        <div className="bg-gray-50 border border-gray-200/90 rounded-lg p-3.5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-gray-700">Terrain Slope</span>
            </div>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${terrainBadgeClass}`}>
              {terrainStatus}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-gray-500">
              {slope > 30 ? "High gravitational shear stress" : "Moderate terrain gradient"}
            </div>
            <div className="text-[10px] font-mono text-gray-400">Source: Bhuvan CartoDEM (30m)</div>
          </div>

          <button
            onClick={() => openTechnicalDrawerWithTab("environment")}
            className="text-[11px] text-accent hover:text-accent font-mono flex items-center justify-between pt-1 border-t border-gray-100 hover:underline"
          >
            <span>Slope, Aspect & Curvature</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Channel 3: Soil Wetness Index */}
        <div className="bg-gray-50 border border-gray-200/90 rounded-lg p-3.5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-gray-400" />
              <span className="text-xs font-bold text-gray-600">Soil Wetness</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-gray-100/80 text-gray-500 border-gray-300">
              UNAVAILABLE
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-gray-500">Outside official product extent</div>
            <div className="text-[10px] font-mono text-gray-400">MOSDAC SMAP/SWI (5°N–24°N)</div>
          </div>

          <div className="pt-1 border-t border-gray-100 flex items-center justify-between">
            <button
              onClick={() => setSoilInfoOpen(!soilInfoOpen)}
              className="text-[11px] text-gray-500 hover:text-gray-700 font-mono flex items-center gap-1 hover:underline"
            >
              <Info className="w-3 h-3 text-accent" />
              <span>Why Unavailable?</span>
            </button>
            <span className="text-[10px] font-mono text-gray-400">Strict Non-Fabrication</span>
          </div>

          {soilInfoOpen && (
            <div className="p-2.5 rounded bg-white border border-gray-200 text-[10px] font-mono text-gray-500 space-y-1 animate-in fade-in">
              <p className="text-gray-600">
                Official MOSDAC Soil Wetness Index raster coverage terminates at 24°N. {selectedConfig.name} is located at {selectedConfig.latitude}°N.
              </p>
              <p className="text-accent">
                Values are strictly preserved as null/UNAVAILABLE and never converted to 0. Active weights re-normalize dynamically.
              </p>
            </div>
          )}
        </div>

        {/* Channel 4: Satellite Change */}
        <div className="bg-gray-50 border border-gray-200/90 rounded-lg p-3.5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Satellite className="w-4 h-4 text-gray-400" />
              <span className="text-xs font-bold text-gray-600">Satellite Change</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-gray-100/80 text-gray-500 border-gray-300">
              UNAVAILABLE
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-gray-500">Optical/SAR acquisition pending</div>
            <div className="text-[10px] font-mono text-gray-400">Sentinel-1 / Bhuvan Optical</div>
          </div>

          <div className="pt-1 border-t border-gray-100 flex items-center justify-between">
            <button
              onClick={() => setSatelliteInfoOpen(!satelliteInfoOpen)}
              className="text-[11px] text-gray-500 hover:text-gray-700 font-mono flex items-center gap-1 hover:underline"
            >
              <Info className="w-3 h-3 text-accent" />
              <span>Why Unavailable?</span>
            </button>
            <span className="text-[10px] font-mono text-gray-400">Strict Non-Fabrication</span>
          </div>

          {satelliteInfoOpen && (
            <div className="p-2.5 rounded bg-white border border-gray-200 text-[10px] font-mono text-gray-500 space-y-1 animate-in fade-in">
              <p className="text-gray-600">
                No fresh Sentinel-1 / SAR interferometric coherence pair processed in the current ingestion cycle.
              </p>
              <p className="text-accent">
                Channel remains UNAVAILABLE without default penalty. Weight factor redistributed to terrain & kinematics.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
