"use client";

import React, { useState } from "react";
import { SensorScene } from "./SensorScene";
import { SensorInspector } from "./SensorInspector";
import { SensorTelemetryStrip } from "./SensorTelemetryStrip";
import { SensorEventTimeline } from "./SensorEventTimeline";
import { SensorLegend, VisualLayers } from "./SensorLegend";
import { useDashboard, PilotLocationKey } from "../dashboard/DashboardContext";
import { WifiOff, Radio, Info } from "lucide-react";

export const SensorIntelligence: React.FC = () => {
  const { isWsConnected, setSelectedLocation } = useDashboard();

  const [layers, setLayers] = useState<VisualLayers>({
    sensors: true,
    network: true,
    rainfall: true,
    movement: true,
    vibration: true,
    labels: true,
  });

  const handleToggleLayer = (layer: keyof VisualLayers) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleFocusSensor = (sensorId: string) => {
    if (sensorId.includes("GHY")) setSelectedLocation("guwahati");
    else if (sensorId.includes("SLG")) setSelectedLocation("shillong");
    else if (sensorId.includes("TWA")) setSelectedLocation("tawang");
  };

  return (
    <div className="space-y-4 select-none">
      {/* 1. Connection Warning Banner if WebSocket Offline */}
      {!isWsConnected && (
        <div className="p-3 bg-red-950/40 border border-red-200 rounded-lg flex items-center justify-between text-xs font-mono text-red-300">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-red-600 shrink-0" />
            <span>
              TELEMETRY CONNECTION DISCONNECTED — Showing last-known station readings. Real-time MQTT/WebSocket reconnecting...
            </span>
          </div>
          <span className="text-[10px] text-red-600 font-bold font-medium text-gray-400">
            Offline Mode
          </span>
        </div>
      )}

      {/* 2. Live Telemetry Summary Strip */}
      <SensorTelemetryStrip />

      {/* 3. Main 3D Sensor Intelligence Field & Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: 3D Visualization & Scientific Legend */}
        <div className="lg:col-span-8 space-y-3">
          <SensorScene layers={layers} />
          <SensorLegend layers={layers} onToggleLayer={handleToggleLayer} />
        </div>

        {/* Right: Selected Sensor Detail Inspector */}
        <div className="lg:col-span-4">
          <SensorInspector onFocusSensor={handleFocusSensor} />
          <SensorEventTimeline />
        </div>
      </div>
    </div>
  );
};
