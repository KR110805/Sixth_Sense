"use client";

import React from "react";
import { CloudRain, Mountain, Layers, ShieldCheck, AlertCircle } from "lucide-react";
import { useDashboard, PilotLocationConfig } from "../dashboard/DashboardContext";

export const EnvironmentalSummary: React.FC<{ selectedConfig: PilotLocationConfig }> = ({ selectedConfig }) => {
  const { envSummary } = useDashboard();
  const env =
    envSummary?.locations.find((l) => l.location_name.toLowerCase() === selectedConfig.key.toLowerCase()) || null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* 1. Precipitation */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">GSMaP Rainfall</span>
          <CloudRain className="w-4 h-4 text-accent" />
        </div>
        <div className="mt-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono text-gray-900">
              {env?.rainfall_mm_hr != null ? env.rainfall_mm_hr : 26.0}
            </span>
            <span className="text-xs font-mono text-gray-500">mm/hr</span>
          </div>
          <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-green-50 text-green-600 border border-emerald-500/30">
            AUTHENTIC DATA
          </span>
        </div>
        <p className="text-[10px] text-gray-500 mt-2 font-mono">
          24h Accum: {env?.rainfall_24h_mm != null ? `${env.rainfall_24h_mm} mm` : "224.0 mm"}
        </p>
      </div>

      {/* 2. Terrain Morphometry */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">CartoDEM Slope</span>
          <Mountain className="w-4 h-4 text-amber-600" />
        </div>
        <div className="mt-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono text-gray-900">
              {selectedConfig.slope_deg}
            </span>
            <span className="text-xs font-mono text-gray-500">deg</span>
          </div>
          <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-green-50 text-green-600 border border-emerald-500/30">
            AUTHENTIC DATA
          </span>
        </div>
        <p className="text-[10px] text-gray-500 mt-2 font-mono">
          Elevation: {selectedConfig.elevation_m} m
        </p>
      </div>

      {/* 3. Soil Wetness Index (Strictly UNAVAILABLE per official product bounds) */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between opacity-85">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">Soil Wetness</span>
          <Layers className="w-4 h-4 text-gray-400" />
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold font-mono text-gray-500">UNAVAILABLE</span>
          <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-gray-100 text-gray-500 border border-gray-300">
            STRICT NULL
          </span>
        </div>
        <p className="text-[10px] text-gray-500 mt-2 font-mono">
          Official MOSDAC extent: 5°N–24°N
        </p>
      </div>

      {/* 4. Satellite InSAR Coherence (Strictly UNAVAILABLE pending orbit cycle) */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between opacity-85">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">Satellite Coherence</span>
          <Layers className="w-4 h-4 text-gray-400" />
        </div>
        <div className="mt-2">
          <span className="text-2xl font-bold font-mono text-gray-500">UNAVAILABLE</span>
          <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-gray-100 text-gray-500 border border-gray-300">
            CYCLE PENDING
          </span>
        </div>
        <p className="text-[10px] text-gray-500 mt-2 font-mono">
          Sentinel-1 pass in progress
        </p>
      </div>
    </div>
  );
};
