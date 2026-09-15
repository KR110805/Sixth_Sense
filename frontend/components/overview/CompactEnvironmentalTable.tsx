"use client";

import React from "react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

const statusBadge = (status: string) => {
  switch (status) {
    case "AUTHENTIC":
      return <span className="text-[11px] font-medium text-green-700 bg-green-50 px-1.5 py-0.5 rounded">Available</span>;
    case "SIMULATED":
      return <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Simulated</span>;
    case "UNAVAILABLE":
      return <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">Unavailable</span>;
    case "RECONSTRUCTED":
      return <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">Reconstructed</span>;
    default:
      return <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">Unknown</span>;
  }
};

export const CompactEnvironmentalTable: React.FC = () => {
  const { envSummary, telemetryMap } = useDashboard();

  const rows = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const cfg = PILOT_LOCATIONS[key];
    const env = envSummary?.locations.find((l) => l.location_name.toLowerCase() === key);
    const telemetry = telemetryMap[cfg.sensor_id];

    const rainfall = env?.rainfall_mm_hr ?? telemetry?.rainfall_mm_hr;
    const soilStatus = env?.provenance?.soil_wetness?.status ?? "UNAVAILABLE";
    const groundMovement = telemetry?.ground_movement_mm;
    const rainfallStatus = env?.provenance?.rainfall?.status ?? (rainfall !== null && rainfall !== undefined ? "AUTHENTIC" : "UNAVAILABLE");

    return {
      name: cfg.name,
      rainfall: rainfall !== null && rainfall !== undefined ? `${rainfall.toFixed(1)} mm/h` : "—",
      soil: soilStatus === "UNAVAILABLE" ? "—" : (env?.soil_wetness_index?.toFixed(1) ?? "—"),
      soilStatus,
      groundMovement: groundMovement !== null && groundMovement !== undefined
        ? `${groundMovement.toFixed(1)} mm`
        : "—",
      sensorStatus: telemetry ? "SIMULATED" : "UNAVAILABLE",
      rainfallStatus,
    };
  });

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Environmental conditions</h3>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-100">
              <th className="pb-2 px-1 font-medium">Location</th>
              <th className="pb-2 px-1 font-medium">Rainfall</th>
              <th className="pb-2 px-1 font-medium">Soil moisture</th>
              <th className="pb-2 px-1 font-medium">Ground motion</th>
              <th className="pb-2 px-1 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((row) => (
              <tr key={row.name}>
                <td className="py-2 px-1 font-medium text-gray-900">{row.name}</td>
                <td className="py-2 px-1 text-gray-700 font-mono text-[11px]">{row.rainfall}</td>
                <td className="py-2 px-1 text-gray-700 font-mono text-[11px]">
                  {row.soil === "—" ? (
                    <span className="text-gray-400">—</span>
                  ) : row.soil}
                </td>
                <td className="py-2 px-1 text-gray-700 font-mono text-[11px]">{row.groundMovement}</td>
                <td className="py-2 px-1 text-right">{statusBadge(row.rainfallStatus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
