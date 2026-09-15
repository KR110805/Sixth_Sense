"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, TrendingUp, Minus } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

export const LocationStatusTable: React.FC = () => {
  const { riskSummary } = useDashboard();

  const getSeverityBadge = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-red-50 text-red-600 border-red-200 font-bold";
      case "HIGH":
        return "bg-amber-50 text-amber-600 border-amber-200 font-semibold";
      case "MODERATE":
        return "bg-yellow-50 text-yellow-600 border-yellow-200";
      case "LOW":
      default:
        return "bg-green-500/15 text-green-600 border-green-200";
    }
  };

  const getAlertBadge = (score: number) => {
    if (score > 75) return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-50 text-red-600 border border-red-200 font-bold">WARNING</span>;
    if (score > 50) return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-600 border border-amber-200">WATCH</span>;
    return <span className="text-gray-400 font-mono text-xs">—</span>;
  };

  const getTrendIcon = (trend: string) => {
    if (trend === "RAPID_INCREASE" || trend === "CRITICAL_SPIKE" || trend === "SLOW_INCREASE") {
      return (
        <span className="flex items-center gap-1 text-amber-600 font-mono text-xs">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>↑</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-gray-500 font-mono text-xs">
        <Minus className="w-3.5 h-3.5" />
        <span>→</span>
      </span>
    );
  };

  const locations = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const cfg = PILOT_LOCATIONS[key];
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    return {
      key,
      name: cfg.name,
      district: cfg.district,
      state: cfg.state,
      elevation: cfg.elevation_m,
      slope: cfg.slope_deg,
      score: risk?.risk_score ?? (key === "guwahati" ? 48 : key === "shillong" ? 63 : 68),
      severity: risk?.risk_level ?? (key === "guwahati" ? "MODERATE" : "HIGH"),
      trend: risk?.trend ?? (key === "tawang" ? "STABLE" : "SLOW_INCREASE"),
      primaryDriver: risk?.top_contributing_factors?.[0]?.name ?? (key === "tawang" ? "Steep Slope (CartoDEM)" : "Precipitation (GSMaP)"),
      sensorId: cfg.sensor_id,
    };
  });

  return (
    <div className="bg-white border border-gray-200 rounded overflow-hidden">
      <div className="p-3 border-b border-gray-200 flex items-center justify-between bg-gray-50/40">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 font-semibold">
            Pilot Location Risk Status
          </h2>
          <p className="text-[11px] text-gray-500">
            Real-time deterministic hazard index across North Eastern Region monitoring corridor
          </p>
        </div>
        <Link
          href="/locations"
          className="text-xs font-mono text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors"
        >
          <span>View All Details</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-sans">
          <thead>
            <tr className="border-b border-gray-200 text-[11px] font-mono text-gray-500 font-medium text-gray-400 bg-gray-50">
              <th className="py-2.5 px-3">Location</th>
              <th className="py-2.5 px-3">District / State</th>
              <th className="py-2.5 px-3">Risk Score</th>
              <th className="py-2.5 px-3">Severity</th>
              <th className="py-2.5 px-3">Trend</th>
              <th className="py-2.5 px-3">Primary Hazard Driver</th>
              <th className="py-2.5 px-3">Alert</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {locations.map((loc) => (
              <tr
                key={loc.key}
                className="hover:bg-gray-100/40 transition-colors group cursor-pointer"
              >
                <td className="py-2.5 px-3">
                  <Link href={`/locations/${loc.key}`} className="font-semibold text-gray-900 group-hover:text-accent">
                    {loc.name}
                  </Link>
                  <span className="block text-[10px] font-mono text-gray-500">{loc.sensorId}</span>
                </td>
                <td className="py-2.5 px-3 text-gray-600">
                  <span>{loc.district}</span>
                  <span className="block text-[10px] text-gray-500">{loc.state}</span>
                </td>
                <td className="py-2.5 px-3">
                  <span className="font-mono text-base font-bold text-gray-900">{loc.score}</span>
                  <span className="text-[11px] font-mono text-gray-500"> / 100</span>
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-mono border font-medium text-gray-400 ${getSeverityBadge(
                      loc.severity
                    )}`}
                  >
                    {loc.severity}
                  </span>
                </td>
                <td className="py-2.5 px-3">{getTrendIcon(loc.trend)}</td>
                <td className="py-2.5 px-3 text-gray-600 truncate max-w-[200px]">
                  {loc.primaryDriver}
                </td>
                <td className="py-2.5 px-3">{getAlertBadge(loc.score)}</td>
                <td className="py-2.5 px-3 text-right">
                  <Link
                    href={`/locations/${loc.key}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 text-xs font-mono border border-gray-300 transition-colors"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
