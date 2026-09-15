"use client";

import React from "react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

export const RiskDriversSection: React.FC = () => {
  const { riskSummary, selectedLocation } = useDashboard();

  // Aggregate drivers across all locations
  const driverMap: Record<string, number> = {};
  const locationKeys: PilotLocationKey[] = ["guwahati", "shillong", "tawang"];

  locationKeys.forEach((key) => {
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    const factors = risk?.top_contributing_factors ?? [];
    factors.forEach((f) => {
      const name = f.name.replace(/Heavy |Steep |GSMaP |Bhuvan /gi, "").trim();
      const normalized = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
      driverMap[normalized] = (driverMap[normalized] || 0) + f.weight_pct;
    });
  });

  // Default if no data
  const drivers = Object.keys(driverMap).length > 0
    ? Object.entries(driverMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, weight]) => ({ name, weight }))
    : [
        { name: "Rainfall accumulation", weight: 36 },
        { name: "Terrain susceptibility", weight: 24 },
        { name: "Ground movement", weight: 3 },
      ];

  const maxWeight = Math.max(...drivers.map((d) => d.weight), 1);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Why is the risk elevated?</h3>
      <div className="space-y-3">
        {drivers.map((driver) => (
          <div key={driver.name}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-700">{driver.name}</span>
              <span className="text-xs text-gray-400 font-mono">{driver.weight.toFixed(0)}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gray-800 rounded-full transition-all duration-500"
                style={{ width: `${(driver.weight / maxWeight) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
