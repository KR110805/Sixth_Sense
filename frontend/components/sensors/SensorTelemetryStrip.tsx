"use client";

import React, { useMemo } from "react";
import { Radio, AlertTriangle, ShieldAlert, CloudRain, Activity, Waves, Clock } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS } from "../dashboard/DashboardContext";

export const SensorTelemetryStrip: React.FC = () => {
  const { telemetryMap, isTelemetryStale, activeAlerts, isWsConnected } = useDashboard();

  const metrics = useMemo(() => {
    const readings = Object.values(telemetryMap || {});
    const totalConfigured = Object.keys(PILOT_LOCATIONS).length;
    
    // Status counts
    const onlineCount = isTelemetryStale ? 0 : readings.length;
    const staleCount = isTelemetryStale ? readings.length : 0;
    const anomalyCount = readings.filter(
      (r) => (r.quality_flag || "").toUpperCase() === "ANOMALY"
    ).length;
    const alertCount = activeAlerts?.length || 0;

    // Peak rainfall across stations
    const rainfalls = readings
      .map((r) => r.rainfall_mm_hr)
      .filter((v): v is number => v != null && v >= 0);
    const peakRainfall = rainfalls.length > 0 ? Math.max(...rainfalls) : null;

    // Max ground movement
    const movements = readings
      .map((r) => r.ground_movement_mm)
      .filter((v): v is number => v != null && v >= 0);
    const maxMovement = movements.length > 0 ? Math.max(...movements) : null;
    let movementState = "Baseline";
    let movementColor = "text-green-600";
    if (maxMovement != null) {
      if (maxMovement > 15.0) {
        movementState = "Critical";
        movementColor = "text-red-600";
      } else if (maxMovement > 5.0) {
        movementState = "Elevated";
        movementColor = "text-amber-600";
      } else if (maxMovement > 0.5) {
        movementState = "Active";
        movementColor = "text-accent";
      }
    }

    // Max vibration
    const vibrations = readings
      .map((r) => r.vibration_g)
      .filter((v): v is number => v != null && v >= 0);
    const maxVibration = vibrations.length > 0 ? Math.max(...vibrations) : null;
    let vibrationState = "Normal";
    let vibrationColor = "text-green-600";
    if (maxVibration != null) {
      if (maxVibration > 0.1) {
        vibrationState = "Elevated";
        vibrationColor = "text-red-600";
      } else if (maxVibration > 0.04) {
        vibrationState = "Active";
        vibrationColor = "text-amber-600";
      }
    }

    return {
      totalConfigured,
      onlineCount,
      staleCount,
      anomalyCount,
      alertCount,
      peakRainfall,
      movementState,
      movementColor,
      vibrationState,
      vibrationColor,
    };
  }, [telemetryMap, isTelemetryStale, activeAlerts]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 bg-white border border-gray-200 rounded p-3 text-xs font-mono select-none">
      {/* 1. Online */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Sensors Online</span>
          <Radio className={`w-3 h-3 ${isWsConnected ? "text-green-600" : "text-gray-400"}`} />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-lg font-bold text-green-600">
            {metrics.onlineCount}
          </span>
          <span className="text-[10px] text-gray-400">/ {metrics.totalConfigured}</span>
        </div>
      </div>

      {/* 2. Stale */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Sensors Stale</span>
          <Clock className={`w-3 h-3 ${metrics.staleCount > 0 ? "text-amber-600" : "text-gray-400"}`} />
        </div>
        <div className="mt-1">
          <span
            className={`text-lg font-bold ${
              metrics.staleCount > 0 ? "text-amber-600" : "text-gray-600"
            }`}
          >
            {metrics.staleCount}
          </span>
        </div>
      </div>

      {/* 3. Anomalies */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Anomalies</span>
          <AlertTriangle className={`w-3 h-3 ${metrics.anomalyCount > 0 ? "text-red-600" : "text-gray-400"}`} />
        </div>
        <div className="mt-1">
          <span
            className={`text-lg font-bold ${
              metrics.anomalyCount > 0 ? "text-red-600 animate-pulse" : "text-gray-600"
            }`}
          >
            {metrics.anomalyCount}
          </span>
        </div>
      </div>

      {/* 4. Active Alerts */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Active Alerts</span>
          <ShieldAlert className={`w-3 h-3 ${metrics.alertCount > 0 ? "text-red-600" : "text-gray-400"}`} />
        </div>
        <div className="mt-1">
          <span
            className={`text-lg font-bold ${
              metrics.alertCount > 0 ? "text-red-600" : "text-gray-600"
            }`}
          >
            {metrics.alertCount}
          </span>
        </div>
      </div>

      {/* 5. Peak Rainfall */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Rainfall Peak</span>
          <CloudRain className="w-3 h-3 text-accent" />
        </div>
        <div className="mt-1">
          <span className="text-base font-bold text-gray-900">
            {metrics.peakRainfall != null ? `${metrics.peakRainfall.toFixed(1)}` : "—"}
          </span>
          <span className="text-[9px] text-gray-500 ml-1">mm/hr</span>
        </div>
      </div>

      {/* 6. Ground Movement */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Ground Movement</span>
          <Activity className={`w-3 h-3 ${metrics.movementColor}`} />
        </div>
        <div className="mt-1">
          <span className={`text-sm font-bold ${metrics.movementColor} uppercase`}>
            {metrics.movementState}
          </span>
        </div>
      </div>

      {/* 7. Vibration */}
      <div className="flex flex-col justify-between p-2 bg-gray-50 rounded border border-gray-200 col-span-2 sm:col-span-1">
        <div className="flex items-center justify-between text-gray-500 text-[10px]">
          <span>Vibration</span>
          <Waves className={`w-3 h-3 ${metrics.vibrationColor}`} />
        </div>
        <div className="mt-1">
          <span className={`text-sm font-bold ${metrics.vibrationColor} uppercase`}>
            {metrics.vibrationState}
          </span>
        </div>
      </div>
    </div>
  );
};
