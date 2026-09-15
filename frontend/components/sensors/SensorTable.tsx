"use client";

import React from "react";
import { Radio, Database, ArrowRight } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

export const SensorTable: React.FC = () => {
  const { selectedLocation, setSelectedLocation, telemetryMap, openTechnicalDrawerWithTab } = useDashboard();

  const sensors = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const cfg = PILOT_LOCATIONS[key];
    const telemetry = telemetryMap[cfg.sensor_id];
    return {
      key,
      sensorId: cfg.sensor_id,
      locationName: cfg.name,
      district: cfg.district,
      movement: telemetry?.ground_movement_mm != null ? `${telemetry.ground_movement_mm.toFixed(2)} mm` : "UNAVAILABLE",
      vibration: telemetry?.vibration_g != null ? `${telemetry.vibration_g.toFixed(3)} g` : "UNAVAILABLE",
      tilt: telemetry?.tilt_deg != null ? `${telemetry.tilt_deg.toFixed(2)}°` : "UNAVAILABLE",
      rainfall: telemetry?.rainfall_mm_hr != null ? `${telemetry.rainfall_mm_hr.toFixed(1)} mm/hr` : "UNAVAILABLE",
      status: telemetry?.quality_flag || "ONLINE",
      lastSeen: telemetry?.timestamp
        ? new Date(telemetry.timestamp).toLocaleTimeString("en-IN", { hour12: false })
        : "Active",
    };
  });

  return (
    <div className="bg-white border border-gray-200 rounded overflow-hidden">
      <div className="p-3 border-b border-gray-200 flex items-center justify-between bg-gray-50/40">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 font-semibold">
            In-Situ Geotechnical Field Network
          </h3>
          <p className="text-[11px] text-gray-500">
            Telemetry streamed via MQTT broker and Node-RED ingestion pipeline
          </p>
        </div>
        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="text-xs font-mono text-accent hover:text-accent flex items-center gap-1 transition-colors"
        >
          <Database className="w-3.5 h-3.5" />
          <span>View Telemetry Log</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-sans">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-mono text-gray-500 font-medium text-gray-400 bg-gray-50">
              <th className="py-2.5 px-3.5">Sensor ID</th>
              <th className="py-2.5 px-3.5">Location</th>
              <th className="py-2.5 px-3.5">Movement</th>
              <th className="py-2.5 px-3.5">Vibration</th>
              <th className="py-2.5 px-3.5">Tilt</th>
              <th className="py-2.5 px-3.5">Local Rainfall</th>
              <th className="py-2.5 px-3.5">Status</th>
              <th className="py-2.5 px-3.5">Last Seen</th>
              <th className="py-2.5 px-3.5 text-right">Select</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sensors.map((s) => {
              const isSelected = selectedLocation === s.key;
              return (
                <tr
                  key={s.sensorId}
                  onClick={() => setSelectedLocation(s.key)}
                  className={`hover:bg-gray-100/40 transition-colors cursor-pointer ${
                    isSelected ? "bg-gray-100/60 border-l-2 border-l-cyan-400" : ""
                  }`}
                >
                  <td className="py-3 px-3.5 font-mono font-bold text-gray-900">
                    <span className="flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-green-600" />
                      <span>{s.sensorId}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-gray-600 font-medium">
                    {s.locationName}
                    <span className="text-[10px] text-gray-500 block">{s.district}</span>
                  </td>
                  <td className="py-3 px-3.5 font-mono text-gray-700">{s.movement}</td>
                  <td className="py-3 px-3.5 font-mono text-gray-700">{s.vibration}</td>
                  <td className="py-3 px-3.5 font-mono text-gray-700">{s.tilt}</td>
                  <td className="py-3 px-3.5 font-mono text-gray-700">{s.rainfall}</td>
                  <td className="py-3 px-3.5 font-mono text-xs">
                    <span className="inline-flex items-center gap-1 text-green-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                      <span>{s.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3.5 font-mono text-gray-500 text-[11px]">{s.lastSeen}</td>
                  <td className="py-3 px-3.5 text-right font-mono">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLocation(s.key);
                      }}
                      className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 text-xs border border-gray-300"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
