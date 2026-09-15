"use client";

import React from "react";
import { SensorScene } from "./SensorScene";
import { useDashboard } from "./DashboardContext";
import { Radio, ArrowRight, ShieldCheck, Activity, Cpu } from "lucide-react";

export const SensorIntelligence: React.FC = () => {
  const { openTechnicalDrawerWithTab, isWsConnected, isTelemetryStale } = useDashboard();

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-gray-100 text-accent border border-gray-300">
              <Radio className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-bold text-gray-900 font-medium">
              Sensor Intelligence Visualization
            </h3>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-cyan-950 text-accent border border-cyan-800">
              THREE.JS 3D SCENE
            </span>
          </div>
          <p className="text-[11px] text-gray-500 font-mono">
            Deterministic spatial representation of geotechnical field nodes driven by live MQTT telemetry
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-50 border border-gray-200 text-gray-600">
            <span
              className={`w-2 h-2 rounded-full ${
                isWsConnected && !isTelemetryStale ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <span>{isWsConnected ? "Mesh Connected (3 Nodes)" : "Connecting Mesh..."}</span>
          </div>

          <button
            onClick={() => openTechnicalDrawerWithTab("telemetry")}
            className="text-accent hover:text-accent flex items-center gap-1 hover:underline"
          >
            <span>Inspect Stream</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas */}
      <SensorScene />

      {/* Telemetry Visual Mapping Documentation Legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-1 text-[10px] font-mono text-gray-500">
        <div className="bg-gray-50 p-2 rounded border border-gray-200">
          <span className="text-accent font-bold block">Rainfall Velocity:</span>
          <span>Mapped from rainfall_mm_hr</span>
        </div>

        <div className="bg-gray-50 p-2 rounded border border-gray-200">
          <span className="text-amber-300 font-bold block">Vibration Waves:</span>
          <span>Wave amplitude from vibration_g</span>
        </div>

        <div className="bg-gray-50 p-2 rounded border border-gray-200">
          <span className="text-rose-300 font-bold block">Displacement:</span>
          <span>Vector shift from movement_mm</span>
        </div>

        <div className="bg-gray-50 p-2 rounded border border-gray-200">
          <span className="text-emerald-300 font-bold block">Anomaly Detection:</span>
          <span>Beacon pulse on anomaly flag</span>
        </div>
      </div>
    </div>
  );
};
