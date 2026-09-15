"use client";

import React from "react";
import { SensorIntelligence } from "../../components/sensors/SensorIntelligence";
import { SensorNetwork } from "../../components/sensors/SensorNetwork";
import { SensorTable } from "../../components/sensors/SensorTable";
import { Database } from "lucide-react";
import { useDashboard } from "../../components/dashboard/DashboardContext";

export default function SensorsPage() {
  const { openTechnicalDrawerWithTab } = useDashboard();

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">
            Live telemetry from geotechnical IoT stations across 3 pilot locations
          </p>
          <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500">
            <span><span className="font-medium text-gray-700">3</span> stations</span>
            <span><span className="font-medium text-gray-700">14</span> channels</span>
            <span><span className="font-medium text-amber-600">0</span> stale</span>
            <span><span className="font-medium text-red-600">0</span> anomalies</span>
          </div>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-gray-50 text-gray-700 text-xs border border-gray-200 transition-colors self-start sm:self-auto"
        >
          <Database className="w-3.5 h-3.5 text-gray-400" />
          <span>View telemetry stream</span>
        </button>
      </div>

      {/* 3D Sensor Intelligence */}
      <SensorIntelligence />

      {/* Sensor Summary Metrics */}
      <SensorNetwork />

      {/* Sensor Network Table */}
      <SensorTable />

      {/* Pipeline Documentation */}
      <div className="p-4 bg-white border border-gray-200 rounded-lg text-xs">
        <div className="text-sm font-medium text-gray-700 mb-2">
          Telemetry → Visual Behavior Mappings
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-gray-500">
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
            <span className="text-gray-700 font-medium block">Ground Movement</span>
            <span>3D vector length proportional to mm displacement</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
            <span className="text-gray-700 font-medium block">Triaxial Vibration</span>
            <span>Concentric wave amplitude proportional to g-force</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
            <span className="text-gray-700 font-medium block">Rainfall Rate</span>
            <span>Particle density (0–1200 drops) and velocity</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
            <span className="text-gray-700 font-medium block">Inclinometer Tilt</span>
            <span>Mast angular deflection from inclinometer reading</span>
          </div>
        </div>
      </div>
    </div>
  );
}
