"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Search, TrendingUp, Minus } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../../components/dashboard/DashboardContext";

export default function LocationsPage() {
  const { riskSummary, telemetryMap } = useDashboard();
  const [searchQuery, setSearchQuery] = useState("");

  const riskColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "text-risk-critical bg-risk-critical-bg";
      case "HIGH": return "text-risk-high bg-risk-high-bg";
      case "MODERATE": return "text-risk-moderate bg-risk-moderate-bg";
      default: return "text-risk-low bg-risk-low-bg";
    }
  };

  const locations = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const cfg = PILOT_LOCATIONS[key];
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    const telemetry = telemetryMap[cfg.sensor_id];

    return {
      key,
      name: cfg.name,
      district: cfg.district,
      state: cfg.state,
      coordinates: `${cfg.latitude.toFixed(4)}°N, ${cfg.longitude.toFixed(4)}°E`,
      elevation: cfg.elevation_m,
      riskScore: risk?.risk_score ?? (key === "guwahati" ? 48 : key === "shillong" ? 63 : 68),
      severity: risk?.risk_level ?? (key === "guwahati" ? "MODERATE" : "HIGH"),
      trend: risk?.trend ?? (key === "tawang" ? "STABLE" : "SLOW_INCREASE"),
      primaryDriver: risk?.top_contributing_factors?.[0]?.name ?? (key === "tawang" ? "Steep Terrain Slope" : "Heavy GSMaP Rainfall"),
      sensorId: cfg.sensor_id,
      sensorStatus: telemetry ? "ONLINE" : "NOMINAL",
      lastUpdated: risk?.timestamp
        ? new Date(risk.timestamp).toLocaleTimeString("en-IN", { hour12: false })
        : "—",
    };
  });

  const filtered = locations.filter(
    (loc) =>
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.state.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">
            Operational monitoring stations across the North Eastern Region
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search station or district..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent w-56"
            />
          </div>
          <span className="px-2.5 py-2 rounded-lg bg-gray-100 text-xs text-gray-500">
            {filtered.length} stations
          </span>
        </div>
      </div>

      {/* Locations Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-400 bg-gray-50/50">
                <th className="py-3 px-4 font-medium">Location</th>
                <th className="py-3 px-4 font-medium">District & State</th>
                <th className="py-3 px-4 font-medium">Coordinates</th>
                <th className="py-3 px-4 font-medium">Risk</th>
                <th className="py-3 px-4 font-medium">Trend</th>
                <th className="py-3 px-4 font-medium">Primary Driver</th>
                <th className="py-3 px-4 font-medium">Sensor</th>
                <th className="py-3 px-4 font-medium text-right">Updated</th>
                <th className="py-3 px-4 font-medium text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((loc) => (
                <tr
                  key={loc.key}
                  className="hover:bg-gray-50 transition-colors group"
                >
                  <td className="py-3 px-4 font-medium text-gray-900">
                    <Link href={`/locations/${loc.key}`} className="flex items-center gap-1.5 hover:text-accent">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 group-hover:text-accent" />
                      <span>{loc.name}</span>
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-gray-600">
                    <div>{loc.district}</div>
                    <div className="text-xs text-gray-400">{loc.state}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-gray-500">
                    {loc.coordinates}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-gray-900">{Math.round(loc.riskScore)}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${riskColor(loc.severity)}`}>
                        {loc.severity}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {loc.trend?.includes("INCREASE") || loc.trend?.includes("SPIKE") ? (
                      <span className="flex items-center gap-1 text-risk-moderate text-xs">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Increasing
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-400 text-xs">
                        <Minus className="w-3.5 h-3.5" />
                        Stable
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-600 text-xs max-w-[180px] truncate">
                    {loc.primaryDriver}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                      {loc.sensorId}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-gray-400">
                    {loc.lastUpdated}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/locations/${loc.key}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs border border-gray-200 transition-colors"
                    >
                      View
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
