"use client";

import React from "react";
import { Info, Eye, EyeOff, Radio, AlertTriangle, Clock, Layers } from "lucide-react";

export interface VisualLayers {
  sensors: boolean;
  network: boolean;
  rainfall: boolean;
  movement: boolean;
  vibration: boolean;
  labels: boolean;
}

interface SensorLegendProps {
  layers: VisualLayers;
  onToggleLayer: (layer: keyof VisualLayers) => void;
}

export const SensorLegend: React.FC<SensorLegendProps> = ({ layers, onToggleLayer }) => {
  return (
    <div className="p-3 bg-gray-50/80 border border-gray-200 rounded-lg text-xs font-mono select-none space-y-3">
      {/* Visual Layer Toggles */}
      <div>
        <div className="flex items-center gap-1.5 text-[10px] uppercase text-gray-500 font-bold mb-2">
          <Layers className="w-3.5 h-3.5 text-accent" />
          <span>3D Visualization Layers</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onToggleLayer("sensors")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.sensors
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.sensors ? <Eye className="w-3 h-3 text-green-600" /> : <EyeOff className="w-3 h-3" />}
            <span>Sensors</span>
          </button>

          <button
            onClick={() => onToggleLayer("network")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.network
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.network ? <Eye className="w-3 h-3 text-accent" /> : <EyeOff className="w-3 h-3" />}
            <span>Network</span>
          </button>

          <button
            onClick={() => onToggleLayer("rainfall")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.rainfall
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.rainfall ? <Eye className="w-3 h-3 text-blue-400" /> : <EyeOff className="w-3 h-3" />}
            <span>Rainfall</span>
          </button>

          <button
            onClick={() => onToggleLayer("movement")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.movement
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.movement ? <Eye className="w-3 h-3 text-amber-600" /> : <EyeOff className="w-3 h-3" />}
            <span>Movement</span>
          </button>

          <button
            onClick={() => onToggleLayer("vibration")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.vibration
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.vibration ? <Eye className="w-3 h-3 text-purple-400" /> : <EyeOff className="w-3 h-3" />}
            <span>Vibration</span>
          </button>

          <button
            onClick={() => onToggleLayer("labels")}
            className={`px-2 py-1 rounded text-[11px] border transition-colors flex items-center gap-1.5 ${
              layers.labels
                ? "bg-gray-100 text-gray-700 border-gray-300"
                : "bg-white/60 text-gray-400 border-gray-200"
            }`}
          >
            {layers.labels ? <Eye className="w-3 h-3 text-gray-700" /> : <EyeOff className="w-3 h-3" />}
            <span>Labels</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-200">
        {/* Sensor Status Guide */}
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase text-gray-500 font-bold block">
            Sensor Status
          </span>
          <div className="space-y-1 text-[11px] text-gray-600">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span>Live Telemetry Active</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Stale (&gt;30s Inactive)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>Geotechnical Anomaly</span>
            </div>
          </div>
        </div>

        {/* Telemetry Visual Encodings */}
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase text-gray-500 font-bold block">
            Telemetry Visual Encodings
          </span>
          <div className="space-y-1 text-[11px] text-gray-600">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Rainfall:</span>
              <span className="text-gray-700">Particle density &amp; velocity</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Ground Movement:</span>
              <span className="text-gray-700">Vector length &amp; color</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Vibration:</span>
              <span className="text-gray-700">Concentric ripple amplitude</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Inclinometer Tilt:</span>
              <span className="text-gray-700">Physical mast deflection</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
