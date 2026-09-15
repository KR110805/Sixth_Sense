"use client";

import React from "react";
import { Layers, Eye, EyeOff, Compass, MapPin } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

export interface MapLayerState {
  contours: boolean;
  sensors: boolean;
  corridors: boolean;
  zones: boolean;
  drainage: boolean;
}

export const MapControls: React.FC<{
  layers: MapLayerState;
  onToggleLayer: (layer: keyof MapLayerState) => void;
}> = ({ layers, onToggleLayer }) => {
  const { selectedLocation, setSelectedLocation, riskSummary } = useDashboard();

  return (
    <div className="w-64 bg-white border border-gray-200 rounded p-3 flex flex-col justify-between h-full shrink-0 text-xs select-none">
      <div className="space-y-4">
        {/* Layer Controls Header */}
        <div className="border-b border-gray-200 pb-2">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-gray-700 font-medium text-gray-400">
            <Layers className="w-3.5 h-3.5 text-accent" />
            <span>GIS Layer Control</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-0.5">Toggle spatial vector layers</p>
        </div>

        {/* Layer Toggle List */}
        <div className="space-y-1.5 font-mono text-[11px]">
          <button
            onClick={() => onToggleLayer("contours")}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              layers.contours
                ? "bg-gray-100 border-gray-300 text-gray-700"
                : "bg-gray-50 border-gray-200 text-gray-400"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded bg-cyan-400"></span>
              <span>Topographic Contours</span>
            </span>
            {layers.contours ? <Eye className="w-3.5 h-3.5 text-accent" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onToggleLayer("sensors")}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              layers.sensors
                ? "bg-gray-100 border-gray-300 text-gray-700"
                : "bg-gray-50 border-gray-200 text-gray-400"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded bg-emerald-400"></span>
              <span>Geotechnical Nodes</span>
            </span>
            {layers.sensors ? <Eye className="w-3.5 h-3.5 text-green-600" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onToggleLayer("corridors")}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              layers.corridors
                ? "bg-gray-100 border-gray-300 text-gray-700"
                : "bg-gray-50 border-gray-200 text-gray-400"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded bg-amber-400"></span>
              <span>Road Corridors (NH-13/27)</span>
            </span>
            {layers.corridors ? <Eye className="w-3.5 h-3.5 text-amber-600" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onToggleLayer("zones")}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              layers.zones
                ? "bg-gray-100 border-gray-300 text-gray-700"
                : "bg-gray-50 border-gray-200 text-gray-400"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded bg-red-400"></span>
              <span>Hazard Susceptibility</span>
            </span>
            {layers.zones ? <Eye className="w-3.5 h-3.5 text-red-600" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => onToggleLayer("drainage")}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
              layers.drainage
                ? "bg-gray-100 border-gray-300 text-gray-700"
                : "bg-gray-50 border-gray-200 text-gray-400"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded bg-blue-400"></span>
              <span>River Drainage Basins</span>
            </span>
            {layers.drainage ? <Eye className="w-3.5 h-3.5 text-blue-400" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Quick Station Focus */}
        <div className="border-t border-gray-200 pt-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-gray-700 font-medium text-gray-400 mb-2">
            <MapPin className="w-3.5 h-3.5 text-green-600" />
            <span>Station Focus</span>
          </div>
          <div className="space-y-1">
            {(["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
              const cfg = PILOT_LOCATIONS[key];
              const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
              const isSelected = selectedLocation === key;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedLocation(key)}
                  className={`w-full text-left px-2.5 py-1.5 rounded flex items-center justify-between font-mono text-xs transition-colors ${
                    isSelected
                      ? "bg-gray-100 border border-gray-300 text-gray-900 font-bold"
                      : "text-gray-500 hover:text-gray-700 hover:bg-white"
                  }`}
                >
                  <span className="capitalize">{cfg.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded border ${
                      (risk?.risk_score ?? 0) > 50
                        ? "bg-red-500/10 text-red-600 border-red-500/30"
                        : "bg-green-50 text-green-600 border-emerald-500/30"
                    }`}
                  >
                    {risk?.risk_score ?? "--"}/100
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Spatial Reference Footer */}
      <div className="border-t border-gray-200 pt-2 font-mono text-[10px] text-gray-500 space-y-1">
        <div className="flex items-center justify-between">
          <span>CRS:</span>
          <span className="text-gray-500">EPSG:4326 (WGS84)</span>
        </div>
        <div className="flex items-center justify-between">
          <span>DEM:</span>
          <span className="text-gray-500">CartoDEM 30m V3R1</span>
        </div>
        <div className="flex items-center justify-between">
          <span>PRECIP:</span>
          <span className="text-gray-500">GSMaP_ISRO 0.1°</span>
        </div>
      </div>
    </div>
  );
};
